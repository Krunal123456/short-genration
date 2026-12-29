#!/usr/bin/env python3
"""Upload the Bandar Magarmach short to YouTube.
Uses the same OAuth token as other upload scripts.
"""
import os
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

TOKEN_FILE = '/Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json'
VIDEO_FILE = '/Users/krunal/Downloads/youtube_short_genration/output/shortcut_short.mp4'

SCOPES = [
    'https://www.googleapis.com/auth/youtube.upload',
    'https://www.googleapis.com/auth/youtube'
]

def get_authenticated_service():
    creds = None
    if os.path.exists(TOKEN_FILE):
        try:
            creds = Credentials.from_authorized_user_file(TOKEN_FILE, SCOPES)
        except Exception as e:
            print(f"Error loading token: {e}")
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            try:
                creds.refresh(Request())
                with open(TOKEN_FILE, 'w') as f:
                    f.write(creds.to_json())
            except Exception as e:
                print(f"Refresh failed: {e}")
                creds = None
    if not creds or not creds.valid:
        raise RuntimeError("YouTube token missing or invalid – please re‑authenticate.")
    return build('youtube', 'v3', credentials=creds)

def upload_short(youtube):
    if not os.path.exists(VIDEO_FILE):
        raise FileNotFoundError(f"Video not found: {VIDEO_FILE}")
    title = "Bandar aur Magarmach – पंचतंत्र की कहानी | 30‑सेकंड Ghibli‑स्टाइल"
    description = (
        "एक नटखट बंदर, एक लालची मगरमच्छ, और जामुन की पेड़ की कहानी—स्टूडियो घिबली‑प्रेरित जलरंग में। "
        "मुसीबत में घबराहट नहीं, हाज़िरजवाबी बचाती है! 🎨🐒🦖\n\n"
        "🔔 और पंचतंत्र कहानियों के लिए चैनल को सब्सक्राइब करें!"
    )
    body = {
        'snippet': {
            'title': title,
            'description': description,
            'tags': ['panchatantra', 'hindi', 'short', 'ghibli', 'animation', 'monkey', 'crocodile', 'moral', 'subscribe'],
            'categoryId': '1'
        },
        'status': {'privacyStatus': 'public', 'selfDeclaredMadeForKids': False}
    }
    media = MediaFileUpload(VIDEO_FILE, mimetype='video/mp4', resumable=True)
    request = youtube.videos().insert(part=','.join(body.keys()), body=body, media_body=media)
    response = None
    while response is None:
        status, response = request.next_chunk()
        if status:
            print(f"Upload progress: {int(status.progress()*100)}%")
    video_id = response.get('id')
    print(f"✅ Video uploaded! ID: {video_id}")
    print(f"Watch URL: https://www.youtube.com/shorts/{video_id}")
    return video_id

if __name__ == '__main__':
    svc = get_authenticated_service()
    upload_short(svc)
