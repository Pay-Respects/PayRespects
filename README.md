# Pay Respects

A "Press F to Pay Respects" Bot for Fluxer. This bot is built with Fluxer JS and is Able to run on both the Official Fluxer Instance. Or Selfhosted instances at once.

## What the bot does.

In a chat with the bot in it. You type f. and the bot will ping you.

| You send                  | Bot replies                          |
| ------------------------- | ------------------------------------ |
| `f`                       | `@user has paid respects`            |
| `# f` (up to `#### f`)    | `# @user has paid big respects`      |
| `-# f`                    | `-# @user has paid smol respects`    |

## Status

The bot sets its own status to how many Communities it is in 'Watching 0 Communities'
The count is not updated live. it is refreshed when the status switches back from one of the jokes (see below), So Joins and leaves show up after a minute at most.

This is actually possible to overwrite
(Read the .env.example to learn how to configure everything possible, Or just read below)

### How to configure the joke cycles

```
Example1
Example2
example3
```

The normal status. Which is the community count or what you sent in .env stays up for 1 minute. Then it picks a random line from the `statuses.txt` Or what file name you set in .env
Then it shows that line in the status for 10 seconds. Then goes back to the normal status. over and over. 

## Requirements

- Node.js 22.13 or newer

## Setup

```sh
npm install
cp .env.example .env
```
Then go in the .env and configure your settings. Then in your terminal that is added to the folder the bot code is in. you do `npm start`

Give the bot permission to view channels and send messages.

## Configuration

Look in `.env.example for everything you need to know.`

## Notes
- Logs are tagged with the instance name you set. for selfhosts. The official instance will have the tag 'official' It will look like '[NAME] Ready as [BOT NAME]'
- A instance that fails at startup should be logged and skipped. 
- If a instance goes offline well the bot is running. the bot logs '[NAME] Gateway error' 
- The SDK will keep reconnecting once and a while. when it reconnects it will log as '[NAME] Reconnected as [BOT]'