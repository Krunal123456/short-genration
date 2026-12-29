#!/usr/bin/env python3
import os, sys
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

CLIENT_SECRETS_FILE = '/Users/krunal/Downloads/client_secret_708005019776-ul681rmafu5s19m607kgnd1va3ra2dod.apps.googleusercontent.com.json'
TOKEN_FILE = '/Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json'
VIDEO_FILE = '/Users/krunal/Downloads/youtube_short_genration/output/ghibli_5_minute_trap_9_16.mp4'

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
            creds = None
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
        raise RuntimeError("YouTube token expired or missing. Please re-authenticate.")
    return build('youtube', 'v3', credentials=creds)

def upload_short(youtube):
    if not os.path.exists(VIDEO_FILE):
        raise FileNotFoundError(f"Video not found: {VIDEO_FILE}")
    size_mb = os.path.getsize(VIDEO_FILE) / (1024*1024)
    print(f"\nUploading {VIDEO_FILE} ({size_mb:.2f} MB)")
    title = "The 5-Minute Trap: How One Scroll Steals Your Whole Day ⏳🌿 #Shorts"
    description = (
        "It always starts with good intentions: 'Just a 5-minute break.'\n\n"
        "You look down into the glowing mirror. You look up, and the sun has set, the seasons have rushed by, and the task remains untouched.\n\n"
        "Don't let the scroll steal your day—subscribe for more stories worth your time. 🔔\n\n"
        "#Shorts #StudioGhibli #Animation #Productivity #Mindfulness #AnimeShorts #GhibliVibes"
    )
    body = {
        'snippet': {
            'title': title,
            'description': description,
            'tags': ['shorts', 'studio ghibli', 'anime', 'animation', 'ghibli aesthetic', 'productivity', 'procrastination', 'mindfulness', 'cozy animation'],
            'categoryId': '1'  # Film & Animation
        },
        'status': {'privacyStatus': 'public', 'selfDeclaredMadeForKids': False}
    }
    media = MediaFileUpload(VIDEO_FILE, chunksize=2*1024*1024, resumable=True, mimetype='video/mp4')
    request = youtube.videos().insert(part=','.join(body.keys()), body=body, media_body=media)
    print('Uploading…')
    response = None
    while response is None:
        status, response = request.next_chunk()
        if status:
            print(f"{int(status.progress()*100)}% uploaded")
    vid = response.get('id')
    print(f"\n✅ Uploaded! Video ID: {vid}")
    print(f"Watch: https://www.youtube.com/shorts/{vid}")
    return response

if __name__ == '__main__':
    try:
        yt = get_authenticated_service()
        upload_short(yt)
    except Exception as e:
        print('Upload failed:', e)
        sys.exit(1)
