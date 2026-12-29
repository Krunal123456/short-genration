#!/usr/bin/env python3
"""Upload Hindi 3D Billion-Dollar Cube Scale Short to YouTube."""
import os
from google_auth_oauthlib.flow import InstalledAppFlow
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

CLIENT_SECRETS_FILE = '/Users/krunal/Downloads/client_secret_708005019776-ul681rmafu5s19m607kgnd1va3ra2dod.apps.googleusercontent.com.json'
TOKEN_FILE = '/Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json'
VIDEO_FILE = '/Users/krunal/Downloads/youtube_short_genration/output/hindi_wealth_billion_short.mp4'
THUMB_FILE = '/Users/krunal/Downloads/youtube_short_genration/temp_render/hindi_wealth_thumb.jpg'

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

    title = "1 मिलियन बनाम 1 बिलियन डॉलर—3D में असली फर्क देख चौंक जाओगे! 🤯💰 #shorts"
    description = (
        "हम अक्सर मिलियन और बिलियन को एक जैसा समझ लेते हैं—पर 3D में इनका असली अंतर होश उड़ा देता है! 💰🏙️\n\n"
        "1 सोने का क्यूब = $1 मिलियन (10 लाख डॉलर)\n"
        "1,000 क्यूब की 25 मंज़िला इमारत = $1 बिलियन!\n\n"
        "👇 कमेंट में बताएं: क्या आपने कभी इतनी बड़ी तुलना 3D में देखी थी? (हाँ / पहली बार)\n"
        "🔔 ऐसी ही मज़ेदार 3D विज्ञान और ज्ञानवर्धक वीडियो के लिए चैनल को सब्सक्राइब करें!\n\n"
        "#shorts #3danimation #billionaire #hindifacts #money #scale #bhavtarang #hindi #educational"
    )

    body = {
        'snippet': {
            'title': title,
            'description': description,
            'tags': [
                'shorts', 'youtube shorts', 'hindi facts', 'million vs billion',
                '3d comparison', 'scale comparison', 'wealth scale',
                'hindi explainer', 'bhavtarang', 'hindi'
            ],
            'categoryId': '27',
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
