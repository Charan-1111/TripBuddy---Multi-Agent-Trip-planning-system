from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator


class HotelSearchRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, strict=True)

    query: str = Field(min_length=1, max_length=400)
    limit: int = Field(default=5, ge=0, le=20)


class HotelSearchResult(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str = Field(min_length=1, max_length=300)
    url: HttpUrl
    description: str = Field(max_length=4000)
    relevance_score: float | None = Field(default=None, strict=True, ge=0, le=1)

    @field_validator("url")
    @classmethod
    def reject_credentials(cls, url: HttpUrl) -> HttpUrl:
        if url.username or url.password:
            raise ValueError("Hotel links must not contain credentials")
        return url
