#!/usr/bin/env python3
"""Upload 48s Hindi Voyager 1 Deep-Space Documentary Short to YouTube."""
import os
from google_auth_oauthlib.flow import InstalledAppFlow
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

CLIENT_SECRETS_FILE = '/Users/krunal/Downloads/client_secret_708005019776-ul681rmafu5s19m607kgnd1va3ra2dod.apps.googleusercontent.com.json'
TOKEN_FILE = '/Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json'
VIDEO_FILE = '/Users/krunal/Downloads/youtube_short_genration/output/hindi_voyager1_48s_short.mp4'
THUMB_FILE = '/Users/krunal/Downloads/youtube_short_genration/temp_render/voyager1_thumb.jpg'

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

    title = "24 अरब km दूर से भी पृथ्वी को संदेश भेज रहा है Voyager 1! 🚀🌌 | Space 3D #shorts"
    description = (
        "1977 में लॉन्च हुआ Voyager 1 आज पृथ्वी से 24 अरब किलोमीटर दूर इंटरस्टेलर स्पेस में तैर रहा है—और सिर्फ़ 23 Watt की बिजली से आज भी धरती को सिग्नल भेजता है! 🚀🌌\n\n"
        "• बृहस्पति और आयो फ्लाईबाई\n"
        "• शनि के छल्लों के पार सफ़र\n"
        "• धरती तक सिग्नल पहुँचने में 22+ घंटे लगते हैं!\n\n"
        "👇 कमेंट में बताएं: क्या Voyager 1 कभी किसी एलियन सभ्यता से मिलेगा? (हाँ / शायद)\n"
        "🔔 ऐसे ही अद्भुत 3D अंतरिक्ष और विज्ञान वीडियो के लिए चैनल को सब्सक्राइब करें!\n\n"
        "#shorts #voyager1 #space #nasa #interstellar #hindiscience #3danimation #bhavtarang #astronomy"
    )

    body = {
        'snippet': {
            'title': title,
            'description': description,
            'tags': [
                'shorts', 'youtube shorts', 'voyager 1', 'voyager 1 in hindi',
                'space facts hindi', 'interstellar space', 'jupiter saturn 3d',
                'astronomy hindi', 'bhavtarang', 'hindi'
            ],
            'categoryId': '28',
            'defaultLanguage': 'hi',
            'defaultAudioLanguage': 'hi'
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

    if os.path.exists(THUMB_FILE):
        try:
            thumb_media = MediaFileUpload(THUMB_FILE, mimetype='image/jpeg')
            youtube.thumbnails().set(videoId=video_id, media_body=thumb_media).execute()
            print("✅ Custom thumbnail updated successfully!")
        except Exception as e:
            print(f"Thumbnail note: {e}")

if __name__ == '__main__':
    main()
