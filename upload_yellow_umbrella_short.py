#!/usr/bin/env python3
import os, sys
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

TOKEN_FILE = '/Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json'
VIDEO_FILE = '/Users/krunal/Downloads/youtube_short_genration/output/the_yellow_umbrella_ghibli_short_9_16.mp4'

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
    
    title = "The Yellow Umbrella ☔✨ | Studio Ghibli Love Story #Shorts"
    description = (
        "\"They say summer rain only falls when the sky has a secret to share...\"\n\n"
        "A sudden sun-shower at a quiet coastal hillside station. No umbrella, until a gentle stranger with a bright yellow canvas steps into frame.\n\n"
        "The train came and went, but some destinations aren't places on a map. Sometimes, staying is the journey.\n\n"
        "🔔 Hit Subscribe for more hand-crafted Ghibli stories and animated romance! ✨\n\n"
        "#Shorts #Ghibli #LoveStory #Romance #AnimeShorts #Watercolor #CozyVibes #Animation"
    )
    body = {
        'snippet': {
            'title': title,
            'description': description,
            'tags': [
                'shorts', 'ghibli', 'love story', 'studio ghibli', 'anime romance', 
                'watercolor animation', 'cozy vibes', 'romantic story', 'lofi romance', 'anime aesthetic'
            ],
            'categoryId': '1'  # Film & Animation
        },
        'status': {
            'privacyStatus': 'public',
            'selfDeclaredMadeForKids': False
        }
    }
    media = MediaFileUpload(VIDEO_FILE, mimetype='video/mp4', resumable=True)
    request = youtube.videos().insert(part=','.join(body.keys()), body=body, media_body=media)
    
    response = None
    while response is None:
        status, response = request.next_chunk()
        if status:
            print(f"Upload progress: {int(status.progress() * 100)}%")
            
    video_id = response.get('id')
    print(f"\n✅ Video successfully uploaded to YouTube!")
    print(f"Video ID: {video_id}")
    print(f"Watch URL: https://www.youtube.com/shorts/{video_id}")
    
    # Update custom thumbnail
    try:
        thumb_media = MediaFileUpload("temp_render/yellow_umbrella_stills/scene2_preview.jpg", mimetype="image/jpeg")
        youtube.thumbnails().set(videoId=video_id, media_body=thumb_media).execute()
        print("✅ Custom thumbnail updated successfully!")
    except Exception as e:
        print(f"Thumbnail note: {e}")
        
    return video_id

if __name__ == '__main__':
    service = get_authenticated_service()
    upload_short(service)
