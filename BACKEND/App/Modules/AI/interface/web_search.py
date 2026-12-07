import os
from urllib.parse import urlsplit

import requests
from langchain_core.messages import AIMessage


class WebSearchError(RuntimeError):
    pass


def quick_search(question: str) -> AIMessage:
    api_key = os.getenv("TAVILY_API_KEY")
    if not api_key:
        raise WebSearchError("Quick Search is unavailable because Tavily is not configured.")

    try:
        response = requests.post(
            "https://api.tavily.com/search",
            headers={"Authorization": f"Bearer {api_key}"},
            json={
                "query": question,
                "search_depth": "basic",
                "max_results": 4,
                "include_answer": "basic",
            },
            timeout=(3, 12),
        )
        response.raise_for_status()
        result = response.json()
    except requests.RequestException as exc:
        raise WebSearchError("Quick Search is temporarily unavailable. Please try again.") from exc

    sources = []
    excerpts = []
    for item in result.get("results") or []:
        url = item.get("url") or ""
        try:
            parsed = urlsplit(url)
            if parsed.scheme not in ("http", "https") or not parsed.hostname:
                continue
        except ValueError:
            continue
        sources.append({"title": item.get("title") or parsed.hostname, "url": url})
        excerpt = item.get("content")
        if excerpt:
            excerpts.append(excerpt)

    answer = result.get("answer") or "\n\n".join(excerpts)
    return AIMessage(
        content=answer or "Quick Search found no results for that question.",
        additional_kwargs={"web_sources": sources},
    )
