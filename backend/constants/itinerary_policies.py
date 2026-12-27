ITINERARY_POLICY = """
Plan suggested activities for the destination, preferences and group in travel_requirements.
Use one day per calendar date, inclusive, numbered consecutively starting at 1.
Use local 24-hour HH:MM times. Keep each day to 1–12 activities.
Give each activity a positive duration_minutes and an estimated transfer_minutes
AFTER it to reach the next stop (zero for the last stop). Leave enough time for both
before the next start. Finish regular activities by midnight. Preserve the destination.
Use overnight_transport only for explicitly supplied overnight travel. Set overnight
to departure and arrival ISO datetimes with UTC offsets, ending the next local day.
Match elapsed minutes, leave room for transfers and never invent scheduled services.
Classify each activity as activity, food or local_transport. Use precise venue names in location.
Use the requested currency. Set cost_scope to PER_GROUP or PER_PERSON.
Use decimal strings for money and null for unknown costs. Totals cover the whole group.
Keep activity costs within the group's total budget. Never assert the entire trip is affordable.
Only suggest activities. Omit flight and hotel records, transport schedules, provider claims,
references, reservations, contact information, links and markup from all text fields.
Leave arrival and departure arrangements flexible. Prices are estimates only.
"""
