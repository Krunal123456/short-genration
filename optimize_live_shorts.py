#!/usr/bin/env python3
"""Optimize live Panchatantra Shorts metadata, playlist, and engagement comments."""
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build

TOKEN_FILE = '/Users/krunal/Downloads/youtube_short_genration/telephone_riddle_short_vertical_9_16/youtube_token.json'
SCOPES = [
    'https://www.googleapis.com/auth/youtube.upload',
    'https://www.googleapis.com/auth/youtube',
    'https://www.googleapis.com/auth/youtube.force-ssl'
]

creds = Credentials.from_authorized_user_file(TOKEN_FILE, SCOPES)
youtube = build('youtube', 'v3', credentials=creds)

UPDATES = [
    {
        'id': '2OER8osDvRQ',
        'title': 'उड़ते कछुए की एक गलती... 😱🐢 | कछुआ और हंस #shorts',
        'description': (
            'हवा में उड़ते कछुए ने बस एक शब्द बोला—और सीधी ज़मीन पर आ गिरा! 😱🐢\n\n'
            'पंचतंत्र की प्रसिद्ध कहानी "कछुआ और हंस" से सीख: समय पर मौन रहना ही सबसे बड़ी समझदारी है।\n\n'
            '👇 कमेंट में बताएं: क्या कछुए को चुप रहना चाहिए था? (हाँ / नहीं)\n'
            '🔔 रोज़ ऐसी ही कहानियों के लिए चैनल को सब्सक्राइब करें!\n\n'
            '#shorts #panchatantra #hindikahaniya #kachhuaaurhans #moralstories #storytime #hindi #kahani'
        ),
        'tags': [
            'shorts', 'youtube shorts', 'panchatantra stories in hindi', 'hindi kahaniya',
            'kachhua aur hans', 'talkative tortoise', 'moral stories in hindi',
            'bachon ki kahani', 'ghibli style animation', 'hindi story', 'kahani'
        ],
        'comment': '👇 आपकी क्या राय है? क्या कछुए को लोगों की बात अनसुनी करके चुप रहना चाहिए था? कमेंट में "हाँ" या "नहीं" लिखें! 🐢✨'
    },
    {
        'id': 'QCjyqmd9ozI',
        'title': 'नीले रंग में गिरकर बना जंगल का राजा! 😱🐺 | नीला सियार #shorts',
        'description': (
            'एक साधारण सियार नीले रंग के हौद में गिरा और पूरे जंगल का राजा बन बैठा—पर एक रात उसकी पोल खुल गई! 😱🐺\n\n'
            'पंचतंत्र की प्रसिद्ध कहानी "नीला सियार" से सीख: झूठ का मुखौटा ज़्यादा देर नहीं टिकता।\n\n'
            '👇 कमेंट में बताएं: आपको यह कहानी कैसी लगी?\n'
            '🔔 रोज़ नई पंचतंत्र कहानी के लिए सब्सक्राइब करें!\n\n'
            '#shorts #panchatantra #neelasiyar #hindikahaniya #moralstories #bluejackal #hindi #kahani'
        ),
        'tags': [
            'shorts', 'youtube shorts', 'panchatantra stories in hindi', 'hindi kahaniya',
            'neela siyar', 'the blue jackal', 'moral stories in hindi',
            'bachon ki kahani', 'ghibli style animation', 'hindi story', 'kahani'
        ],
        'comment': '👇 अगर आप जंगल के जानवर होते, तो क्या नीले सियार को अपना राजा मान लेते? कमेंट में बताएं! 🐺💙'
    }
]

for item in UPDATES:
    vid_id = item['id']
    # Fetch existing snippet to preserve categoryId / defaultAudioLanguage if any
    existing = youtube.videos().list(id=vid_id, part='snippet').execute()['items'][0]
    snippet = existing['snippet']
    snippet['title'] = item['title']
    snippet['description'] = item['description']
    snippet['tags'] = item['tags']
    snippet['defaultLanguage'] = 'hi'
    snippet['defaultAudioLanguage'] = 'hi'

    youtube.videos().update(
        part='snippet',
        body={'id': vid_id, 'snippet': snippet}
    ).execute()
    print(f"✅ Updated metadata for {vid_id}: {item['title']}")

    # Post engagement comment
    try:
        youtube.commentThreads().insert(
            part='snippet',
            body={
                'snippet': {
                    'videoId': vid_id,
                    'topLevelComment': {
                        'snippet': {
                            'textOriginal': item['comment']
                        }
                    }
                }
            }
        ).execute()
        print(f"💬 Posted engagement comment on {vid_id}")
    except Exception as e:
        print(f"⚠️ Comment note on {vid_id}: {e}")

# Create or find Panchatantra Playlist
pl_title = 'पंचतंत्र की अमर कहानियाँ 🎨 | Panchatantra Hindi Shorts'
playlists = youtube.playlists().list(mine=True, part='snippet', maxResults=25).execute().get('items', [])
pl_id = None
for pl in playlists:
    if 'Panchatantra' in pl['snippet']['title'] or 'पंचतंत्र' in pl['snippet']['title']:
        pl_id = pl['id']
        print(f"📂 Found existing playlist: {pl['snippet']['title']} ({pl_id})")
        break

if not pl_id:
    pl_res = youtube.playlists().insert(
        part='snippet,status',
        body={
            'snippet': {
                'title': pl_title,
                'description': 'Studio Ghibli शैली में पंचतंत्र की ज्ञानवर्धक और मजेदार हिंदी कहानियाँ। रोज़ एक नई कहानी!'
            },
            'status': {'privacyStatus': 'public'}
        }
    ).execute()
    pl_id = pl_res['id']
    print(f"📂 Created new playlist: {pl_title} ({pl_id})")

# Add Panchatantra Shorts to playlist
existing_items = youtube.playlistItems().list(playlistId=pl_id, part='snippet', maxResults=50).execute().get('items', [])
existing_vid_ids = {i['snippet']['resourceId']['videoId'] for i in existing_items}

for vid_id in ['2OER8osDvRQ', 'QCjyqmd9ozI', 'iNwlWe9S6Y8']:
    if vid_id not in existing_vid_ids:
        youtube.playlistItems().insert(
            part='snippet',
            body={
                'snippet': {
                    'playlistId': pl_id,
                    'resourceId': {
                        'kind': 'youtube#video',
                        'videoId': vid_id
                    }
                }
            }
        ).execute()
        print(f"➕ Added {vid_id} to playlist {pl_id}")
    else:
        print(f"✓ {vid_id} already in playlist {pl_id}")
