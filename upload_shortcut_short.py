#!/usr/bin/env python3
import os, sys
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

CLIENT_SECRETS_FILE = '/Users/krunal/Downloads/client_secret_708005019776-ul681rmafu5s19m607kgnd1va3ra2dod.apps.googleusercontent.com.json'
TOKEN_FILE = '/Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json'
VIDEO_FILE = '/Users/krunal/Downloads/youtube_short_genration/output/shortcut_film_9_16.mp4'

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
    title = "Why Overthinking Shortcuts Fails Every Time 😂 #Shorts"
    description = (
        "Why spend 5 minutes doing a chore when you can spend 6 hours building a shortcut machine?\n\n"
        "A funny prehistoric stickman dark comedy about productivity and over-engineering.\n\n"
        "#Shorts #Stickman #Animation #DarkComedy #Productivity #FunnyAnimation"
    )
    body = {
        'snippet': {
            'title': title,
            'description': description,
            'tags': ['shorts', 'stickman', 'animation', 'funny animation', 'dark comedy', 'productivity', 'prehistoric', 'relatable humor'],
            'categoryId': '23'  # Comedy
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
