from constants.search_limits import MAX_DISPLAY_FLIGHTS, MAX_DISPLAY_HOTELS

FINAL_RESPONSE_POLICY = f"""
Select up to {MAX_DISPLAY_FLIGHTS} distinct relevant flight status references and up to {MAX_DISPLAY_HOTELS} hotel
research references from the given snapshot for requested services only.
Return only typed references. Use empty lists for missing evidence.
Never generate facts, prose, links, prices, actions or additional identifiers.
"""
