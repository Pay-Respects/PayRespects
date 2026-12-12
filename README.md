# Pay Respects

A "Press F to Pay Respects" Bot for Fluxer. This bot is built with Fluxer JS and is Able to run on both the Official Fluxer Instance. Or Selfhosted instances at once.

## What the bot does.

In a chat with the bot in it. You type f. and the bot will ping you.

| You send                  | Bot replies                          |
| ------------------------- | ------------------------------------ |
| `f`                       | `@user has paid respects`            |
| `# f` (up to `#### f`)    | `# @user has paid big respects`      |
| `-# f`                    | `-# @user has paid smol respects`    |
| `**f**`                   | `-# @user was pretty bold to pay respects`    |
| `*f*`                     | `-# @user has paid fancy respects`    |
| `> [!TIP] F`              | `> [!TIP] @user has tipped respects`    |
| `> [!CAUTION] F`          | `> [!CAUTION] @user cautiously paid respects`    |
| `> [!NOTE] F`             | `> [!NOTE] @user has noted respects`    |
| `> [!WARNING] F`          | `> [!WARNING] @user has dangerously paid respects`    |
| `> [!IMPORTANT] F`        | `> [!IMPORTANT] @user has paid respects`    |
| `- f`                     | `- @user has listed their respects` |
| `F!`                      | `@user enthusiastically pays respects` |
| `F?`                      | `@user is questioning the respects` |
| `f <3`                    | `@user has paid heartfelt respects` |
| `f>>>`                    | `@user has paid respects at T U R B O speed` |
| `-f`                    | `@user has taken back their respects` |
| `f<<<`                    | `@user has paid respects lazily` |
| `~~~f~~~`                    | `@user has ghosted their respects` |
| `f.exe`                    | `@user has executed their respects` |
| `f o7`                    | `@user has saluted while paying respects` |
| `f~`                    | `@user has paid wavy respects` |
| `f+`                    | `@user has added extra respects` |
| `f^`                    | `@user has elevated their respects` |
| `F$`                    | `@user has paid expensive respects` |
| `F?!`                    | `@user has paid questionable respects` |

We have an `||f||` trigger with the response `@user has secretly paid respects` 
I cant put it in the markdown because it will break the markdown. so im putting it here instead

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

## Requirements, If you are looking for docker instructions. see [here](https://github.com/Pay-Respects/PayRespects#docker-setup)

- Node.js 22.13 or newer

## Setup

```sh
npm install
cp .env.example .env
```
Then go in the .env and configure your settings. Then in your terminal that is added to the folder the bot code is in. you do `npm start`

Give the bot permission to view channels and send messages.

## Docker Setup

## Requirements

- Docker
- Docker Compose

## Setup

Our setup is very simple. We have an Installation script that will pull every file you need to run PayRespects on Docker. 

Run our install script on your terminal. Make sure you are in the folder where you want the PayRespects files to be stored

Linux/macOS
```sh
bash <(curl -fsSL "https://raw.githubusercontent.com/Pay-Respects/PayRespects-Docker/main/install.sh")
```

Windows PowerShell
```sh
irm "https://raw.githubusercontent.com/Pay-Respects/PayRespects-Docker/main/install.ps1" | iex
```
Once the three files have downloaded, open the `.env` file. It explains what each setting does and how to configure it.

Fill in the settings you want to use. Leave settings empty if you don't need them, Or remove them entirely from the `.env`.

```
docker compose pull
docker compose up -d
```
The bot should be running. If you make any changes to .env and want them to take effect, just run `docker compose up -d`

## Commands

PayRespects has a additional command besides just pressing F

`pr!stats`
will make the bot respond with the following information

- Fluxer REST
- Fluxer gateway
- Memory
- Uptime
- Communities

## Configuration

Look in `.env.example for everything you need to know.`

## Notes
- Logs are tagged with the instance name you set. for selfhosts. The official instance will have the tag 'official' It will look like '[NAME] Ready as [BOT NAME]'
- A instance that fails at startup will be skipped. 
- If a instance goes offline well the bot is running. the bot logs '[NAME] Gateway error' 
- The SDK will keep reconnecting once and a while. when it reconnects it will log as '[NAME] Reconnected as [BOT]'