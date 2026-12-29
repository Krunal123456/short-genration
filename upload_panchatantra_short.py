#!/usr/bin/env python3
import os, sys
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

TOKEN_FILE = '/Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json'
VIDEO_FILE = '/Users/krunal/Downloads/youtube_short_genration/output/panchatantra_hindi_short_9_16.mp4'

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
    
    title = "चालाक खरगोश और घमंडी शेर 🐰🦁 | Panchatantra Hindi Story #Shorts"
    description = (
        "पंचतंत्र की सबसे लोकप्रिय और प्रेरणादायक कहानी: 'चालाक खरगोश और घमंडी शेर' (The Clever Rabbit and the Arrogant Lion).\n\n"
        "जब एक नन्हे खरगोश ने अपनी अक्ल और चतुराई से जंगल के सबसे खूंखार और अहंकारी शेर को गहरे कुएं में गिरा दिया!\n\n"
        "💡 कहानी की सीख: 'ताकत से बड़ी होती है अक्ल!'\n\n"
        "🔔 ऐसी और सुंदर पंचतंत्र व नैतिक कहानियों के लिए हमारे चैनल को सब्सक्राइब जरूर करें!\n\n"
        "#Shorts #Panchatantra #HindiKahaniya #MoralStories #HindiStories #Animation #KidsStories #Storytime"
    )
    body = {
        'snippet': {
            'title': title,
            'description': description,
            'tags': [
                'shorts', 'panchatantra', 'hindi kahaniya', 'moral stories', 
                'chalak khargosh aur ghamandi sher', 'clever rabbit and lion', 
                'hindi cartoon', 'panchatantra stories in hindi', 'kids stories', 'bedtime stories'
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
    return video_id

if __name__ == '__main__':
    service = get_authenticated_service()
    upload_short(service)
