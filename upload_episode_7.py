#!/usr/bin/env python3
"""Upload Episode 7 (बगुला और केकड़ा / The Heron and the Crab) Clean Cinematic Short to YouTube."""
import os
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

TOKEN_FILE = '/Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json'
VIDEO_FILE = '/Users/krunal/Downloads/youtube_short_genration/output/panchatantra_bagula_aur_kekda_cinematic.mp4'
THUMB_FILE = '/Users/krunal/Downloads/youtube_short_genration/temp_render/heron_crab_thumb.jpg'
PLAYLIST_ID = 'PLR8JTkN6tHxs'

SCOPES = [
    'https://www.googleapis.com/auth/youtube.upload',
    'https://www.googleapis.com/auth/youtube'
]

def get_authenticated_service():
    creds = Credentials.from_authorized_user_file(TOKEN_FILE, SCOPES)
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
            with open(TOKEN_FILE, 'w') as f:
                f.write(creds.to_json())
    return build('youtube', 'v3', credentials=creds)

def main():
    youtube = get_authenticated_service()
    if not os.path.exists(VIDEO_FILE):
        raise FileNotFoundError(f"Video not found: {VIDEO_FILE}")

    title = "बगुले का झूठा नाटक और केकड़े की चाल! 🦀🦢 | बगुला और केकड़ा #shorts"
    description = (
        "एक ढोंगी बगुले ने मछलियों को झूठी कहानी सुनाकर अपने जाल में फँसाया—पर जब बारी एक बुद्धिमान केकड़े की आई, तो बगुले का पूरा खेल उल्टा पड़ गया!\n\n"
        "📖 पंचतंत्र की सीख: दुश्मन की मीठी बातों पर कभी आँख मूँदकर भरोसा न करें। सही समय पर सतर्कता ही सबसे बड़ी रक्षा है।\n\n"
        "👇 कमेंट में बताएं: क्या आपको केकड़े की समझदारी पसंद आई?\n"
        "🔔 ऐसी ही साफ़ और ज्ञानवर्धक कहानियों के लिए चैनल को सब्सक्राइब करें।\n\n"
        "#shorts #panchatantra #bagulaaurkekda #hindikahaniya #moralstories #storytime #hindi #kahani"
    )

    body = {
        'snippet': {
            'title': title,
            'description': description,
            'tags': [
                'shorts', 'youtube shorts', 'panchatantra stories in hindi', 'hindi kahaniya',
                'bagula aur kekda', 'heron and crab', 'moral stories in hindi',
                'animated hindi story', 'hindi story', 'kahani'
            ],
            'categoryId': '1',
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

    try:
        youtube.playlistItems().insert(
            part='snippet',
            body={
                'snippet': {
                    'playlistId': PLAYLIST_ID,
                    'resourceId': {'kind': 'youtube#video', 'videoId': video_id}
                }
            }
        ).execute()
        print(f"➕ Added {video_id} to playlist {PLAYLIST_ID}")
    except Exception as e:
        print(f"Playlist note: {e}")

if __name__ == '__main__':
    main()
