#!/usr/bin/env python3
"""Upload Episode 6 (कौआ और काला सांप / The Crow and the Snake) Viral v2 Short to YouTube and add to playlist."""
import os, sys
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload
from googleapiclient.errors import ResumableUploadError, HttpError

TOKEN_FILE = '/Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json'
VIDEO_FILE = '/Users/krunal/Downloads/youtube_short_genration/output/panchatantra_kaua_aur_saanp_v2_short.mp4'
THUMB_FILE = '/Users/krunal/Downloads/youtube_short_genration/temp_render/crow_snake_images/scene1.jpg'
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

    title = "कौए ने रानी का हार क्यों चुराया? 😱🐦‍⬛ | कौआ और काला सांप #shorts"
    description = (
        "सांप को हराने के लिए एक छोटे कौए ने रानी का नौलखा हार चुरा लिया—आखिर उसने ऐसा क्यों किया? 😱🐦‍⬛🐍\n\n"
        "पंचतंत्र की प्रसिद्ध कहानी 'कौआ और काला सांप' से सीख: जहाँ ताकत काम न आए, वहाँ बुद्धि जीत दिलाती है!\n\n"
        "👇 कमेंट में बताएं: क्या कौए की यह चाल आपको पसंद आई? (हाँ / नहीं)\n"
        "🔔 रोज़ एक नई पंचतंत्र कहानी के लिए चैनल को सब्सक्राइब करें!\n\n"
        "#shorts #panchatantra #kauaaursaanp #hindikahaniya #moralstories #storytime #hindi #kahani"
    )

    body = {
        'snippet': {
            'title': title,
            'description': description,
            'tags': [
                'shorts', 'youtube shorts', 'panchatantra stories in hindi', 'hindi kahaniya',
                'kaua aur saanp', 'crow and snake', 'moral stories in hindi',
                'bachon ki kahani', 'ghibli style animation', 'hindi story', 'kahani'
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
