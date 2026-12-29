#!/usr/bin/env python3
import os, sys
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

CLIENT_SECRETS_FILE = '/Users/krunal/Downloads/client_secret_708005019776-ul681rmafu5s19m607kgnd1va3ra2dod.apps.googleusercontent.com.json'
TOKEN_FILE = '/Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json'
VIDEO_FILE = '/Users/krunal/Downloads/youtube_short_genration/output/paper_cranes_sunset_station_16_9.mp4'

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

def upload_video(youtube):
    if not os.path.exists(VIDEO_FILE):
        raise FileNotFoundError(f"Video not found: {VIDEO_FILE}")
    size_mb = os.path.getsize(VIDEO_FILE) / (1024*1024)
    print(f"\nUploading {VIDEO_FILE} ({size_mb:.2f} MB)")
    title = "The Paper Cranes of Sunset Station 🚂🌸 | A Studio Ghibli Inspired Love Story"
    description = (
        "Every evening at five, the coastal train wound along the sapphire sea in a warm golden glow.\n\n"
        "Two strangers shared the fourth carriage in quiet wonder—until a sudden sea breeze, a scattered sketch, and a tiny folded paper crane changed everything.\n\n"
        "Chapters:\n"
        "0:00 - Act I: The Coastal Train at Five\n"
        "0:30 - Act II: A Sudden Sea Breeze & The Paper Crane\n"
        "1:00 - Act III: Monsoons & The Season of Longing\n"
        "1:30 - Act IV: The Reopened Line & Bluebell Trail\n"
        "2:10 - Epilogue: Sunset Haven (Sharing Tea)\n\n"
        "✦ If stories like this warm your heart, please subscribe to our channel for more hand-crafted animated tales. ✦\n\n"
        "#StudioGhibli #Anime #LoveStory #Animation #GhibliVibes #HandDrawn #Heartwarming #CozyAnime"
    )
    body = {
        'snippet': {
            'title': title,
            'description': description,
            'tags': [
                'Studio Ghibli', 'Ghibli animation', 'anime love story', 'cozy animation', 
                'hand drawn anime', 'heartwarming story', 'paper cranes', 'sunset train', 
                'watercolor animation', 'Miyazaki inspired', 'romantic anime', 'anime short film',
                'peaceful anime', 'relaxing animation', 'wholesome story'
            ],
            'categoryId': '1'  # Film & Animation
        },
        'status': {'privacyStatus': 'public', 'selfDeclaredMadeForKids': False}
    }
    media = MediaFileUpload(VIDEO_FILE, chunksize=2*1024*1024, resumable=True, mimetype='video/mp4')
    request = youtube.videos().insert(part=','.join(body.keys()), body=body, media_body=media)
    print('Uploading to YouTube…')
    response = None
    while response is None:
        status, response = request.next_chunk()
        if status:
            print(f"{int(status.progress()*100)}% uploaded")
    vid = response.get('id')
    print(f"\n✅ Uploaded! Video ID: {vid}")
    print(f"Watch: https://www.youtube.com/watch?v={vid}")
    return response

if __name__ == '__main__':
    try:
        yt = get_authenticated_service()
        upload_video(yt)
    except Exception as e:
        print('Upload failed:', e)
        sys.exit(1)
