from youtube_transcript_api import YouTubeTranscriptApi
import re


def extract_video_id(url: str) -> str | None:
    match = re.search(r"[?&]v=([a-zA-Z0-9_-]{11})", url)
    if match:
        return match.group(1)

    match = re.search(r"youtu\.be/([a-zA-Z0-9_-]{11})", url)
    if match:
        return match.group(1)

    return None


def get_transcript(youtube_url: str) -> str:
    video_id = extract_video_id(youtube_url)

    if not video_id:
        raise ValueError("Could not find a valid YouTube video ID in the URL you provided.")

    api = YouTubeTranscriptApi()

    try:
        transcript_segments = api.fetch(video_id, languages=['en', 'en-US', 'en-GB'])

    except Exception:
        try:
            transcript_list = api.list(video_id)
            first_transcript = next(iter(transcript_list))
            transcript_segments = first_transcript.fetch()

        except Exception as e:
            raise ValueError(f"No transcript found for this video. Error: {str(e)}")

    full_text = " ".join(segment.text for segment in transcript_segments)
    return full_text[:4000]
