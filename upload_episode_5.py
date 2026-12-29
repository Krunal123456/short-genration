#!/usr/bin/env python3
"""Upload Episode 5 (कछुआ और हंस / The Talkative Tortoise) 60s Master Short to YouTube."""
import os, sys
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload
from googleapiclient.errors import ResumableUploadError, HttpError

TOKEN_FILE = '/Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json'
VIDEO_FILE = '/Users/krunal/Downloads/youtube_short_genration/output/panchatantra_kachhua_aur_hans_60s_master.mp4'
THUMB_FILE = '/Users/krunal/Downloads/youtube_short_genration/temp_render/tortoise_images/scene2.jpg'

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
        
    title = "कछुआ और हंस 🐢🪿 | The Talkative Tortoise • Panchatantra Stories in Hindi #Shorts"
    description = (
        "पंचतंत्र की अमर कथा: 'कछुआ और हंस' (The Talkative Tortoise / बातूनी कछुआ) Studio Ghibli-शैली में! 🎨\n\n"
        "जब दो हंसों ने अपने प्यारे कछुए दोस्त को आसमान के रास्ते बचाने की अनोखी योजना बनाई, तो कछुए के एक बड़बोले शब्द ने कैसे सब बर्बाद कर दिया?\n\n"
        "📖 कहानी की सीख: 'समय पर मौन रहना ही सबसे बड़ी समझदारी है, बिना सोचे-समझे बोलना विनाश लाता है!'\n\n"
        "🔔 ऐसी और ज्ञानवर्धक पंचतंत्र कहानियों के लिए चैनल को सब्सक्राइब करें!\n\n"
        "#Shorts #Panchatantra #KachhuaAurHans #TalkativeTortoise #HindiKahaniya #MoralStories #GhibliAnimation #StoriesInHindi"
    )
    
    body = {
        'snippet': {
            'title': title,
            'description': description,
            'tags': [
                'shorts', 'panchatantra', 'kachhua aur hans', 'talkative tortoise', 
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
