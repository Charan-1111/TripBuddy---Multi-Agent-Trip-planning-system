import os

import httpx
from dotenv import load_dotenv
from pydantic import ValidationError

from models import HotelSearchRequest, HotelSearchResult, ProviderError, ProviderResult

load_dotenv()


def _failure(code: str, message: str) -> ProviderResult[HotelSearchResult]:
    return ProviderResult[HotelSearchResult](
        provider="tavily",
        status="FAILED",
        errors=[ProviderError(code=code, message=message)],
    )


def tavily_search(query: str, limit: int = 5) -> ProviderResult[HotelSearchResult]:
    try:
        search = HotelSearchRequest(query=query, limit=limit)
    except ValidationError:
        return _failure("INVALID_SEARCH_REQUEST", "Invalid hotel query or result limit.")

    api_key = os.getenv("TAVILY_API_KEY", "").strip()
    if not api_key:
        return _failure("API_NOT_CONFIGURED", "Hotel search is not configured.")

    # The SDK fills in missing results with [], masking malformed responses.
    try:
        response = httpx.post(
            "https://api.tavily.com/search",
            headers={"Authorization": f"Bearer {api_key}"},
            json={"query": search.query, "max_results": search.limit},
            timeout=httpx.Timeout(15, connect=5),
        )
        response.raise_for_status()
        payload = response.json()
    except httpx.TimeoutException:
        return _failure("PROVIDER_TIMEOUT", "Hotel search timed out.")
    except httpx.HTTPStatusError as exc:
        status = exc.response.status_code
        if status in (401, 403):
            return _failure("AUTHENTICATION_FAILED", "Hotel search access was denied.")
        if status in (429, 432, 433):
            return _failure("RATE_LIMITED", "Hotel search usage limit reached.")
        return _failure("PROVIDER_ERROR", "Hotel search provider returned an error.")
    except httpx.RequestError:
        return _failure("NETWORK_ERROR", "Unable to reach the hotel search provider.")
    except ValueError:
        return _failure("INVALID_RESPONSE", "Invalid hotel search response.")
    except Exception:
        return _failure("PROVIDER_ERROR", "Hotel research failed.")

    if not isinstance(payload, dict) or not isinstance(payload.get("results"), list):
        return _failure("INVALID_RESPONSE", "Invalid hotel search response.")

    results = []
    errors = []
    for item in payload["results"]:
        if len(results) >= search.limit:
            break
        try:
            if not isinstance(item, dict):
                raise ValueError("Expected a search record")
            content = item.get("content")
            if content is None or content == "":
                content = item.get("snippet", "")
            results.append(
                HotelSearchResult(
                    title=item.get("title"),
                    url=item.get("url"),
                    description=content,
                    relevance_score=item.get("score"),
                )
            )
        except ValueError:
            errors.append(
                ProviderError(
                    code="INVALID_SEARCH_RESULT",
                    message="Invalid hotel research record.",
                )
            )

    if results:
        status = "PARTIAL_SUCCESS" if errors else "SUCCESS"
    else:
        status = "FAILED" if errors else "NO_RESULTS"

    return ProviderResult[HotelSearchResult](
        provider="tavily", status=status, results=results, errors=errors
    )
