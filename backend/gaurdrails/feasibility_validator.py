from models.feasibility import ActivityVerification, FeasibilityAssessment, FeasibilityIssue
from models.travels import ValidationIssue, time_to_minutes

NON_VISITS = {
    "free_time", "rest", "airport_transfer", "local_transport",
    "overnight_transport", "hotel_check_in", "hotel_check_out",
}


def validate_time_windows(plan, intent):
    """Apply explicit local constraints. Provider search results never set these times."""
    errors = []

    def conflict(code, field, message):
        errors.append(ValidationIssue(code=code, field=field, message=message))

    if intent.arrival_time:
        earliest = time_to_minutes(intent.arrival_time) + (intent.arrival_buffer_minutes or 0)
        if plan.days[0].activities[0].start < earliest:
            conflict("BEFORE_ARRIVAL", "days.0", "Start after arrival and its buffer.")

    if intent.departure_time:
        latest = time_to_minutes(intent.departure_time) - (intent.departure_buffer_minutes or 0)
        last = plan.days[-1].activities[-1]
        if last.end + last.transfer_minutes > latest:
            conflict(
                "DEPARTURE_CONFLICT",
                f"days.{len(plan.days) - 1}",
                "Finish the last visit and transfer before the departure cutoff.",
            )

    for day in plan.days:
        for index, activity in enumerate(day.activities):
            field = f"days.{day.day - 1}.activities.{index}"
            if activity.category == "hotel_check_in" and day.day == 1:
                if intent.hotel_check_in and activity.start < time_to_minutes(intent.hotel_check_in):
                    conflict("EARLY_CHECK_IN", field, "Respect the supplied hotel check-in time.")
            if activity.category == "hotel_check_out" and day.day == len(plan.days):
                if intent.hotel_check_out and activity.end > time_to_minutes(intent.hotel_check_out):
                    conflict("LATE_CHECK_OUT", field, "Complete checkout by the supplied deadline.")
    return errors


def assess_feasibility(plan, days, intent, cache, buffer_minutes):
    assessment = FeasibilityAssessment()

    def warn(code, field, message, source=None):
        assessment.issues.append(FeasibilityIssue(
            code=code, field=field, severity="WARNING", message=message, source_id=source,
        ))

    services = intent.requested_services or []
    if "flight" in services and not (intent.arrival_time and intent.departure_time):
        warn("TRAVEL_TIMES_UNKNOWN", "days", "Check arrival and departure times before travel.")
    hotel_events = any(
        activity.category in ("hotel_check_in", "hotel_check_out")
        for day in plan.days for activity in day.activities
    )
    if ("hotel" in services or hotel_events) and not (intent.hotel_check_in and intent.hotel_check_out):
        warn("HOTEL_TIMES_UNKNOWN", "days", "Confirm check-in and checkout with the hotel.")

    if intent.arrival_time and intent.arrival_buffer_minutes is None:
        warn("ARRIVAL_BUFFER_UNKNOWN", "days", "Allow time to leave the arrival terminal.")
    if intent.departure_time and intent.departure_buffer_minutes is None:
        warn("DEPARTURE_BUFFER_UNKNOWN", "days", "Check how early you need to arrive for departure.")

    cache.populate(days)
    for day, published in zip(plan.days, days, strict=True):
        records = published["activities"]
        for index, activity in enumerate(day.activities):
            record = records[index]
            field = f"days.{day.day - 1}.activities.{index}"
            source = record.get("attraction_id")
            visit = activity.category not in NON_VISITS
            hours = record.get("hours_checked", False)
            checked = record.get("transfer_checked", False)
            assessment.activities_checked += 1
            assessment.opening_hours_checked += int(hours)

            if visit and not source:
                warn("LOCATION_UNKNOWN", field, "Venue location is unverified.")
            if visit and not hours:
                warn("HOURS_UNKNOWN", field, "Check opening hours before visiting.", source)
            if record.get("duration_warning"):
                warn("SHORT_VISIT", field, record["duration_warning"], source)
            elif visit and record.get("duration_status") != "MINIMUM_CHECKED":
                warn("DURATION_ESTIMATE", field, "Visit duration is an estimate.", source)

            has_next = index + 1 < len(records)
            transfer = "NOT_APPLICABLE"
            if has_next:
                target = records[index + 1].get("attraction_id")
                route = cache.routes.get((source, target))
                if route:
                    record["route_to_next"] = route.model_dump()
                    record["transfer_checked"] = checked = True
                    required = route.minutes + buffer_minutes
                    available = day.activities[index + 1].start - activity.end
                    if activity.transfer_minutes < required <= available:
                        # Use existing slack without moving visits or changing opening windows.
                        record["transfer_minutes"] = required
                    elif available < required:
                        message = f"Allocate at least {required} minutes before the next stop."
                        if all(stop.category not in NON_VISITS for stop in day.activities):
                            order = cache.shorter_order(records)
                            if order:
                                message += f" Consider the shorter stop order {order}."

                        assessment.issues.append(FeasibilityIssue(
                            code="INSUFFICIENT_TRANSFER_TIME",
                            field=f"{field}.transfer_minutes",
                            severity="ERROR",
                            source_id=route.source_id,
                            message=message,
                        ))

                if checked:
                    assessment.routes_checked += 1
                    transfer = "ROUTE_CHECKED"
                elif source and source == target:
                    transfer = "NOT_APPLICABLE"
                else:
                    transfer = "ESTIMATED" if activity.transfer_minutes else "UNKNOWN"
                    warn("ROUTE_UNKNOWN", field, "Transfer time is unverified.", source)

            record["verification"] = ActivityVerification(
                location="MATCHED" if source else ("UNVERIFIED" if visit else "NOT_APPLICABLE"),
                opening_hours="WITHIN_HOURS" if hours else ("UNKNOWN" if visit else "NOT_APPLICABLE"),
                visit_duration=record.get("duration_status", "UNVERIFIED"),
                transfer=transfer,
            ).model_dump()

    if any(issue.severity == "ERROR" for issue in assessment.issues):
        assessment.status = "INFEASIBLE"
    elif not assessment.issues:
        assessment.status = "CHECKS_PASSED"
    elif assessment.routes_checked or assessment.opening_hours_checked or any(
        record.get("attraction_id") for day in days for record in day["activities"]
    ):
        assessment.status = "PARTIALLY_VERIFIED"
    return assessment
