#!/usr/bin/env python3
"""Create a new YouTube playlist and add an existing playlist as an item.

The script uses the same OAuth token as other upload scripts:
    /Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json
"""
import os
import sys
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build

# Paths
TOKEN_FILE = '/Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json'
# The playlist we need to add (provided by user)
SOURCE_PLAYLIST_ID = 'PLR8JTkN6tHxs'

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
        raise RuntimeError("YouTube token missing or invalid – please re‑authenticate.")
    return build('youtube', 'v3', credentials=creds)

def create_playlist(youtube, title, description=''):
    body = {
        'snippet': {
            'title': title,
            'description': description,
        },
        'status': {
            'privacyStatus': 'public'
        }
    }
    request = youtube.playlists().insert(part=','.join(body.keys()), body=body)
    response = request.execute()
    return response['id']

def add_playlist_item(youtube, target_playlist_id, source_playlist_id):
    body = {
        'snippet': {
            'playlistId': target_playlist_id,
            'resourceId': {
                'kind': 'youtube#playlist',
                'playlistId': source_playlist_id
            }
        }
    }
    request = youtube.playlistItems().insert(part='snippet', body=body)
    response = request.execute()
    return response['id']

def main():
    youtube = get_authenticated_service()
    # Create a new playlist – you can change the title if you like
    new_title = 'Curated Collection'
    new_desc = 'A playlist containing the user‑provided playlist.'
    print('Creating new playlist...')
    new_playlist_id = create_playlist(youtube, new_title, new_desc)
    print(f'New playlist created: {new_playlist_id}')
    print('Adding provided playlist as an item...')
    item_id = add_playlist_item(youtube, new_playlist_id, SOURCE_PLAYLIST_ID)
    print(f'Item added, ID: {item_id}')
    print('\nYou can view the playlist at:')
    print(f'https://www.youtube.com/playlist?list={new_playlist_id}')

if __name__ == '__main__':
    main()
