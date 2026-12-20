from pydantic import BaseModel

class HotelSearchResult(BaseModel):
    title : str
    url : str
    description : str