#!/usr/bin/env python3
import os
import sys
import json
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

CLIENT_SECRETS_FILE = '/Users/krunal/Downloads/client_secret_708005019776-ul681rmafu5s19m607kgnd1va3ra2dod.apps.googleusercontent.com.json'
TOKEN_FILE = '/Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json'
VIDEO_FILE = '/Users/krunal/Downloads/youtube_short_genration/missing_rupee_riddle_short_9_16/output/film_9_16.mp4'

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
            print(f"Error loading existing token: {e}")
            creds = None

    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            print("Refreshing expired access token...")
            try:
                creds.refresh(Request())
            except Exception as e:
                print(f"Could not refresh token: {e}. Re-authenticating...")
                creds = None

        if not creds:
            from google_auth_oauthlib.flow import InstalledAppFlow
            print("\nStarting OAuth 2.0 flow with client secrets...")
            flow = InstalledAppFlow.from_client_secrets_file(
                CLIENT_SECRETS_FILE,
                scopes=SCOPES,
                redirect_uri='http://localhost:8085/'
            )
            auth_url, _ = flow.authorization_url(prompt='consent', access_type='offline')
            print(f"\n========================================================")
            print(f"👉 Please open this URL in your browser to authorize:")
            print(f"{auth_url}")
            print(f"========================================================\n")
            
            try:
                creds = flow.run_local_server(port=8085, open_browser=True)
            except Exception as e:
                print(f"run_local_server error: {e}")
                raise

        with open(TOKEN_FILE, 'w') as token_out:
            token_out.write(creds.to_json())
        print(f"✅ Credentials saved to {TOKEN_FILE}")

    return build('youtube', 'v3', credentials=creds)

def upload_short(youtube):
    if not os.path.exists(VIDEO_FILE):
        raise FileNotFoundError(f"Video file not found: {VIDEO_FILE}")

    file_size_mb = os.path.getsize(VIDEO_FILE) / (1024 * 1024)
    print(f"\nPreparing to upload: {VIDEO_FILE} ({file_size_mb:.2f} MB)")

    title = "🤔 मिसिंग ₹1 कहाँ गया? होटल रूम की रहस्यमयी पहेली! #Shorts #Hindi #Riddle"
    description = (
        "3 दोस्तों ने ₹30 दिए, मैनेजर ने ₹5 लौटाए, वेटर ने ₹2 अपनी जेब में रख लिए... तो आखिर ₹1 कहाँ गायब हो गया? 🤔💡\n\n"
        "कमेंट में बताएं क्या आपने पहले ही हल सोच लिया था! 👍 Like, Share और Subscribe जरूर करें!\n\n"
        "#Shorts #YouTubeShorts #HindiRiddles #MathParadox #Paheli #Puzzle #BrainTeaser #HindiStories #ViralShorts"
    )

    body = {
        'snippet': {
            'title': title,
            'description': description,
            'tags': ['shorts', 'youtubeshorts', 'hindi riddles', 'math paradox', 'missing rupee riddle', 'paheli', 'puzzle', 'brain teaser', 'stickman animation'],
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

    print("Uploading video to YouTube...")
    response = None
    while response is None:
        status, response = request.next_chunk()
        if status:
            print(f"Uploaded {int(status.progress() * 100)}%")

    print(f"\n🎉 Video uploaded successfully!")
    video_id = response.get('id')
    print(f"Video ID: {video_id}")
    print(f"🔗 Watch URL: https://www.youtube.com/shorts/{video_id}")
    return response

if __name__ == '__main__':
    try:
        yt = get_authenticated_service()
        upload_short(yt)
    except Exception as err:
        print(f"Upload process stopped: {err}")
        sys.exit(1)
