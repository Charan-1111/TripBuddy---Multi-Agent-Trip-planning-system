from math import ceil

from models.travels import ValidationIssue

# Planning estimates only. Never reject a schedule based on these values.
SUGGESTED_MINUTES = {
    "museum": 60,
    "historical_site": 90,
    "park": 45,
    "restaurant": 45,
    "food": 45,
    "shopping": 60,
    "amusement_park": 240,
    "viewpoint": 30,
}
PACE_PERCENT = {"RELAXED": 130, "MODERATE": 100, "FAST": 80}


def check_visit_duration(activity, venue, pace, record, field):
    minimum = venue.minimum_visit_minutes if venue else None
    recommended = venue.recommended_visit_minutes if venue else None
    verified = bool(venue and venue.minimum_verified)

    if verified and activity.duration_minutes < minimum:
        return ValidationIssue(
            code="VISIT_TOO_SHORT",
            field=f"{field}.duration_minutes",
            message=f"Allocate at least {minimum} minutes for this visit.",
        )

    category = (venue.category if venue else None) or activity.category
    baseline = SUGGESTED_MINUTES.get(category.casefold().replace(" ", "_"))
    if baseline and not recommended:
        recommended = ceil(baseline * PACE_PERCENT.get(pace, 100) / 100)

    suggested = max(minimum or 0, recommended or 0)
    if suggested:
        record["suggested_visit_minutes"] = suggested
        record["duration_status"] = "MINIMUM_CHECKED" if verified else "ESTIMATED"
        if activity.duration_minutes < suggested:
            record["duration_warning"] = (
                f"Only {activity.duration_minutes} minutes allocated. "
                f"Consider allowing {suggested} minutes."
            )
    return None
