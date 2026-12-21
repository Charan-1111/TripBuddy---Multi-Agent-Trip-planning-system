from tavily import TavilyClient
import os
from dotenv import load_dotenv

from pydantic import ValidationError

from models import HotelSearchResult, ProviderResult, ProviderError


load_dotenv()

client = TavilyClient(
    api_key=os.getenv("TAVILY_API_KEY")
)

def tavily_search(query: str, limit: int = 5) -> ProviderResult[HotelSearchResult]:
    results = []
    errors = []

    try:
        response = client.search(
            query= query,
            max_results= limit
        )

        for item in response["results"]:
            try:
                results.append(
                    HotelSearchResult(
                        title = item["title"],
                        url = item["url"],
                        description = (
                            item.get("content")
                            or item.get("snippet")
                            or ""
                        ),
                        relevance_score = item.get("score")
                    )
                )
            except (ValidationError, KeyError, TypeError):
                errors.append(
                    ProviderError(
                        code = "INVALID_SEARCH_RESULT",
                        message = "Invalid hotel research record."
                    )
                )
    except ValidationError:
        return ProviderResult[HotelSearchResult](
            provider="tavily",
            status="FAILED",
            errors=[
                ProviderError(
                    code="PROVIDER_ERROR",
                    message="Hotel research failed."
                )
            ]
        )


    if results:
        status = "PARTIAL_SUCCESS" if errors else "SUCCESS"
    elif errors:
        status = "FAILED"
    else:
        stauts = "NO_RESULTS"

    return ProviderResult[HotelSearchResult](
        provider = "tavily",
        status = status,
        results = results,
        errors = errors
    )