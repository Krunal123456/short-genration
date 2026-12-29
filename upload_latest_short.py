#!/usr/bin/env python3
"""Upload the latest generated 60s Master Panchatantra Short (Neela Siyar) to YouTube."""
import os, sys
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload
from googleapiclient.errors import ResumableUploadError, HttpError

TOKEN_FILE = '/Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json'
VIDEO_FILE = '/Users/krunal/Downloads/youtube_short_genration/output/panchatantra_neela_siyar_60s_master.mp4'
THUMB_FILE = '/Users/krunal/Downloads/youtube_short_genration/temp_render/blue_jackal_60s_stills/scene1_splash.jpg'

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
        raise RuntimeError("YouTube token missing or invalid – please re-authenticate.")
    return build('youtube', 'v3', credentials=creds)

def upload_short(youtube):
    if not os.path.exists(VIDEO_FILE):
        raise FileNotFoundError(f"Video not found: {VIDEO_FILE}")
        
    title = "नीला सियार 🐺💙 | The Blue Jackal • Panchatantra Stories in Hindi #Shorts"
    description = (
        "पंचतंत्र की अमर कथा: 'नीला सियार' (The Blue Jackal / असली रंग) Studio Ghibli-शैली में! 🎨\n\n"
        "जब एक साधारण सियार नीले रंग के हौद में गिरकर जंगल का राजा बन बैठा, तो उसकी असलियत कैसे सबके सामने आई?\n\n"
        "📖 कहानी की सीख: 'झूठ का मुखौटा ज़्यादा देर नहीं टिकता, असली पहचान एक दिन सामने आ ही जाती है!'\n\n"
        "🔔 ऐसी और ज्ञानवर्धक पंचतंत्र कहानियों के लिए चैनल को सब्सक्राइब करें!\n\n"
        "#Shorts #Panchatantra #NeelaSiyar #HindiKahaniya #MoralStories #GhibliAnimation #StoriesInHindi"
    )
    
    body = {
        'snippet': {
            'title': title,
            'description': description,
            'tags': [
                'shorts', 'panchatantra', 'neela siyar', 'blue jackal', 
                'hindi kahaniya', 'moral stories', 'ghibli animation', 
                'panchatantra tales', 'kahani in hindi'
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
    
    print(f"Starting upload for: {VIDEO_FILE} ({os.path.getsize(VIDEO_FILE) / (1024*1024):.1f} MB)")
    response = None
    while response is None:
        status, response = request.next_chunk()
        if status:
            print(f"Upload progress: {int(status.progress() * 100)}%")
            
    video_id = response.get('id')
    print(f"\n✅ Video successfully uploaded to YouTube!")
    print(f"Video ID: {video_id}")
    print(f"Watch URL: https://www.youtube.com/shorts/{video_id}")
    
    # Try setting thumbnail
    if os.path.exists(THUMB_FILE):
        try:
            thumb_media = MediaFileUpload(THUMB_FILE, mimetype='image/jpeg')
            youtube.thumbnails().set(videoId=video_id, media_body=thumb_media).execute()
            print("✅ Custom thumbnail updated successfully!")
        except Exception as e:
            print(f"Thumbnail note: {e}")
            
    return video_id

def main():
    try:
        svc = get_authenticated_service()
        upload_short(svc)
    except (ResumableUploadError, HttpError) as e:
        err_str = str(e)
        if "uploadLimitExceeded" in err_str or "quotaExceeded" in err_str:
            print("LIMIT_STILL_ACTIVE: Daily upload limit has not reset yet.")
            sys.exit(42)
        else:
            print(f"Upload error: {e}")
            sys.exit(1)
    except Exception as e:
        print(f"Unexpected error: {e}")
        sys.exit(1)

if __name__ == '__main__':
    main()
