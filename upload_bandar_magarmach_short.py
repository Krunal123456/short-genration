#!/usr/bin/env python3
"""Upload the Ghibli Panchatantra Short (Bandar aur Magarmach) to YouTube."""
import os, sys
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload
from googleapiclient.errors import ResumableUploadError, HttpError

TOKEN_FILE = '/Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json'
VIDEO_FILE = '/Users/krunal/Downloads/youtube_short_genration/output/panchatantra_bandar_magarmach_cinematic_55s.mp4'
THUMB_FILE = '/Users/krunal/Downloads/youtube_short_genration/temp_render/monkey_croc_stills/scene1_preview.jpg'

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
        
    title = "बंदर और मगरमच्छ 🐒🐊 | Panchatantra Stories in Hindi #Shorts"
    description = (
        "पंचतंत्र की अमर कहानी: 'बंदर और मगरमच्छ' (The Monkey and the Crocodile) Ghibli-शैली में!\n\n"
        "जब मगरमच्छ ने बीच नदी में बंदर का कलेजा (दिल) मांगना चाहा, तो चतुर बंदर ने अपनी हाज़िरजवाबी से कैसे बचाई अपनी जान?\n\n"
        "📖 कहानी की सीख: 'मुसीबत में घबराहट नहीं, हाज़िरजवाबी काम आती है!'\n\n"
        "🔔 ऐसी और शिक्षाप्रद पंचतंत्र और लोक कथाओं के लिए चैनल को अभी सब्सक्राइब करें!\n\n"
        "#Shorts #Panchatantra #MoralStories #HindiKahaniya #Ghibli #Animation #StoriesInHindi"
    )
    
    body = {
        'snippet': {
            'title': title,
            'description': description,
            'tags': [
                'shorts', 'panchatantra', 'bandar aur magarmach', 'moral stories', 
                'hindi kahaniya', 'kahani in hindi', 'ghibli', 'animation', 
                'monkey and crocodile', 'panchatantra tales'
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
    
    print(f"Starting upload for: {VIDEO_FILE}")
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
        sys.exit(0)
    except (ResumableUploadError, HttpError) as e:
        err_str = str(e)
        if "uploadLimitExceeded" in err_str or "quotaExceeded" in err_str:
            print("LIMIT_STILL_ACTIVE: Daily upload limit has not reset yet.")
            sys.exit(42) # Custom exit code for limit exceeded
        else:
            print(f"Upload error: {e}")
            sys.exit(1)
    except Exception as e:
        print(f"Unexpected error: {e}")
        sys.exit(1)

if __name__ == '__main__':
    main()
