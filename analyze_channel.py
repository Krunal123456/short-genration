#!/usr/bin/env python3
"""Analyze BhavTarang YouTube channel stats and recent video performance."""
import json
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build

TOKEN_FILE = '/Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json'
SCOPES = [
    'https://www.googleapis.com/auth/youtube.upload',
    'https://www.googleapis.com/auth/youtube'
]

creds = Credentials.from_authorized_user_file(TOKEN_FILE, SCOPES)
youtube = build('youtube', 'v3', credentials=creds)

ch_res = youtube.channels().list(mine=True, part='snippet,statistics,contentDetails').execute()
ch = ch_res['items'][0]
print("=== CHANNEL OVERVIEW ===")
print(f"Title: {ch['snippet']['title']}")
print(f"Created: {ch['snippet']['publishedAt']}")
print(f"Subscribers: {ch['statistics'].get('subscriberCount')}")
print(f"Total Views: {ch['statistics'].get('viewCount')}")
print(f"Total Videos: {ch['statistics'].get('videoCount')}")

uploads_id = ch['contentDetails']['relatedPlaylists']['uploads']
pl_res = youtube.playlistItems().list(playlistId=uploads_id, part='contentDetails', maxResults=25).execute()
vid_ids = [item['contentDetails']['videoId'] for item in pl_res['items']]

vids_res = youtube.videos().list(
    id=','.join(vid_ids),
    part='snippet,contentDetails,statistics,status'
).execute()

print("\n=== RECENT VIDEOS (NEWEST FIRST) ===")
for v in vids_res['items']:
    s = v['snippet']
    st = v['statistics']
    cd = v['contentDetails']
    print(f"- [{v['id']}] {s['publishedAt'][:16]} | dur={cd['duration']} | views={st.get('viewCount', 0)} | likes={st.get('likeCount', 0)} | comments={st.get('commentCount', 0)} | {s['title']}")
