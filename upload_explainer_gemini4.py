#!/usr/bin/env python3
"""Upload 16:9 Google Gemini 4 Lineup & Competitor Benchmark Video to YouTube."""
import os
from google_auth_oauthlib.flow import InstalledAppFlow
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

CLIENT_SECRETS_FILE = '/Users/krunal/Downloads/client_secret_708005019776-ul681rmafu5s19m607kgnd1va3ra2dod.apps.googleusercontent.com.json'
TOKEN_FILE = '/Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json'
VIDEO_FILE = '/Users/krunal/Downloads/youtube_short_genration/output/gemini_4_models_keynote_16x9.mp4'
THUMB_FILE = '/Users/krunal/Downloads/youtube_short_genration/temp_render/gemini_keynote_thumb.jpg'

SCOPES = [
    'https://www.googleapis.com/auth/youtube.upload',
    'https://www.googleapis.com/auth/youtube'
]

def get_authenticated_service():
    creds = None
    if os.path.exists(TOKEN_FILE):
        try:
            creds = Credentials.from_authorized_user_file(TOKEN_FILE, SCOPES)
        except Exception:
            creds = None
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            try:
                creds.refresh(Request())
            except Exception as e:
                print(f"Token refresh failed ({e}), launching OAuth re-authentication...")
                creds = None
        if not creds:
            flow = InstalledAppFlow.from_client_secrets_file(
                CLIENT_SECRETS_FILE,
                scopes=SCOPES,
                redirect_uri='http://localhost:8085/'
            )
            creds = flow.run_local_server(port=8085, open_browser=True)
        with open(TOKEN_FILE, 'w') as f:
            f.write(creds.to_json())
    return build('youtube', 'v3', credentials=creds)

def main():
    youtube = get_authenticated_service()
    if not os.path.exists(VIDEO_FILE):
        raise FileNotFoundError(f"Video not found: {VIDEO_FILE}")

    title = "Google Gemini 4 Explained: Carbon, Neon, Hydrogen vs GPT-5.6 & Claude 5!"
    description = (
        "Google replaced Pro & Flash with the Gemini 4 lineup! Here is a complete, model-by-model breakdown of every latest Google Gemini model and how it compares to OpenAI GPT-5.6 and Anthropic Claude 5.\n\n"
        "⏱️ Models Covered:\n"
        "• Gemini 4 Carbon — Flagship frontier reasoning & scientific research (1M unified context)\n"
        "• Gemini 4 Neon — Heavy coding, ML engineering & xhigh thinking mode\n"
        "• Gemini 4 Hydrogen — Fast, cost-efficient daily workhorse replacing Flash\n"
        "• Gemini 3.5 Flash-Lite — Ultra-low latency & lowest cost at scale\n"
        "• Gemini 4 Live & Decisions 2 — Real-time duplex audio/video & millisecond scoring\n\n"
        "⚔️ Competitor Verdict:\n"
        "• Long Context & Multimodality: Gemini 4 wins\n"
        "• Speed-to-Cost Value: Gemini 4 wins\n"
        "• Hard Math & Terminal Ops: GPT-5.6 leads\n"
        "• Clean Code Refactoring & Tone: Claude 5 leads\n\n"
        "👇 Which AI model is your daily driver? Comment below & Subscribe for weekly AI deep dives!\n\n"
        "#Gemini4 #GoogleAI #AIModels #GPT5 #Claude5 #TechExplainer #ArtificialIntelligence #BhavTarang"
    )

    body = {
        'snippet': {
            'title': title,
            'description': description,
            'tags': [
                'Google Gemini 4', 'Gemini 4 Carbon', 'Gemini 4 Neon', 'Gemini 4 Hydrogen',
                'Gemini vs GPT 5', 'Gemini vs Claude 5', 'Google AI models 2026',
                'AI comparison', 'LLM benchmarks', 'BhavTarang'
            ],
            'categoryId': '28',
            'defaultLanguage': 'en',
            'defaultAudioLanguage': 'en'
        },
        'status': {
            'privacyStatus': 'public',
            'selfDeclaredMadeForKids': False
        }
    }

    media = MediaFileUpload(VIDEO_FILE, mimetype='video/mp4', resumable=True)
    request = youtube.videos().insert(part=','.join(body.keys()), body=body, media_body=media)

    print(f"Starting upload for: {VIDEO_FILE} ({os.path.getsize(VIDEO_FILE) / (1024*1024):.1f} MB)")
    response = None
    while response is None:
        status, response = request.next_chunk()
        if status:
            print(f"Upload progress: {int(status.progress() * 100)}%")

    video_id = response.get('id')
    print(f"\n✅ Video successfully uploaded to YouTube!")
    print(f"Video ID: {video_id}")
    print(f"Watch URL: https://www.youtube.com/watch?v={video_id}")

    if os.path.exists(THUMB_FILE):
        try:
            thumb_media = MediaFileUpload(THUMB_FILE, mimetype='image/jpeg')
            youtube.thumbnails().set(videoId=video_id, media_body=thumb_media).execute()
            print("✅ Custom thumbnail updated successfully!")
        except Exception as e:
            print(f"Thumbnail note: {e}")

if __name__ == '__main__':
    main()
