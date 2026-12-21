from pydantic import BaseModel

class HotelSearchResult(BaseModel):
    title : str
    url : str
    description : str
    relevance_score : float | None = None