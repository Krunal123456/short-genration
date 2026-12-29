#!/usr/bin/env python3
import os
import sys
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

TOKEN_FILE = '/Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json'
VIDEO_FILE = '/Users/krunal/Downloads/youtube_short_genration/three_doors_riddle_short/output/film_9_16.mp4'

SCOPES = [
    'https://www.googleapis.com/auth/youtube.upload',
    'https://www.googleapis.com/auth/youtube'
]

def main():
    if not os.path.exists(TOKEN_FILE):
        print(f"Token file not found: {TOKEN_FILE}")
        sys.exit(1)

    creds = Credentials.from_authorized_user_file(TOKEN_FILE, SCOPES)
    if creds.expired and creds.refresh_token:
        print("Refreshing token...")
        creds.refresh(Request())
        with open(TOKEN_FILE, 'w') as f:
            f.write(creds.to_json())

    youtube = build('youtube', 'v3', credentials=creds)

    if not os.path.exists(VIDEO_FILE):
        print(f"Video file not found: {VIDEO_FILE}")
        sys.exit(1)

    file_size_mb = os.path.getsize(VIDEO_FILE) / (1024 * 1024)
    print(f"Uploading {VIDEO_FILE} ({file_size_mb:.2f} MB)...")

    title = "🔥 99% लोग फेल! 3 दरवाजों की पहेली: स्टिकमैन कैसे बचेगा? 🤔 #Shorts #Hindi #Riddle"
    description = (
        "स्टिकमैन कमरे में बंद है और सामने 3 मौत के दरवाजे हैं!\n"
        "1. धधकती भयंकर आग\n"
        "2. जहरीली जानलेवा गैस\n"
        "3. 3 साल से भूखे आदमखोर शेर!\n\n"
        "स्टिकमैन कौन सा दरवाजा चुनेगा? क्या आपका उत्तर सही था?\n\n"
        "कमेंट में बताएं! 👍 Like करें और Subscribe करें!\n\n"
        "#Shorts #YouTubeShorts #HindiPaheli #Riddle #Puzzle #BrainTeaser #Stickman #SurvivalRiddle"
    )

    body = {
        'snippet': {
            'title': title,
            'description': description,
            'tags': ['shorts', 'youtubeshorts', 'hindi paheli', 'riddle', 'puzzle', 'brain teaser', 'stickman', '3 doors riddle', 'gk', 'quiz'],
            'categoryId': '27'  # Education
        },
        'status': {
            'privacyStatus': 'public',
            'selfDeclaredMadeForKids': False
        }
    }

    media = MediaFileUpload(
        VIDEO_FILE,
        chunksize=1024 * 1024 * 2,
        resumable=True,
        mimetype='video/mp4'
    )

    request = youtube.videos().insert(
        part=','.join(body.keys()),
        body=body,
        media_body=media
    )

    response = None
    while response is None:
        status, response = request.next_chunk()
        if status:
            print(f"Uploaded {int(status.progress() * 100)}%")

    video_id = response.get('id')
    print(f"\n🎉 Video uploaded successfully!")
    print(f"Video ID: {video_id}")
    print(f"🔗 Watch URL: https://www.youtube.com/shorts/{video_id}")
    return response

if __name__ == '__main__':
    main()
