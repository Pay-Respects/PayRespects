# Pay Respects

A "Press F to Pay Respects" Bot for Fluxer. This bot is built with Fluxer JS and is Able to run on both the Official Fluxer Instance. Or Selfhosted instances at once.

## What the bot does.

In a chat with the bot in it. You type f. and the bot will ping you.

To view the triggers the bot has, When the bot is online, you can do `pr!list` to view all the commands. I would list them here, but i dont want it taking up the entire readme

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

## Custom Triggers

The bot supports being able to add custom triggers to Pay Respects. So you aren't just limited to what the bot already has.
You will find a `triggers.json` with its contents being `{}` As of right now. the closed brackets tell the bot there is nothing to load. So it gets skipped.

If you want to add your own custom triggers. Here is some examples you can use.

```json
{
  "example1": { "trigger": "/^f\\s+example1$/i", "reply": "${user} has paid example respects" }
}
```

And if you want more then one it will just be

```json
{
  "example1": { "trigger": "/^f\\s+example1$/i", "reply": "${user} has paid example1 respects" },
  "example2": { "trigger": "/^f\\s+example2$/i", "reply": "${user} has paid example2 respects" },
  "example3": { "trigger": "/^f\\s+example3$/i", "reply": "${user} has paid example3 respects" }
}
```

Be warned that the trigger does use regex for the trigger. so you can do spaces. new lines, Anything. Adding new triggers requires you to restart the bot for it to take effect

## Requirements, If you are looking for docker instructions. see [here](https://github.com/Pay-Respects/PayRespects#docker-setup)

- Node.js 22.13 or newer

## Setup

```sh
npm install
cp .env.example .env
```
Then go in the .env and configure your settings. Then in your terminal that is added to the folder the bot code is in. you do `npm start`

Give the bot permission to view channels and send messages., Please do be aware that this keeps a open terminal the entire time the bot is online. its more like testing then bare metal. hosting it on baremetal with systemctl will be in the docs soon, once i have motivation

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
- Fluxer.js Version

## Configuration

Look in `.env.example for everything you need to know.`

## Notes
- Logs are tagged with the instance name you set. for selfhosts. The official instance will have the tag 'official' It will look like '[NAME] Ready as [BOT NAME]'
- A instance that fails at startup will be skipped. 
- If a instance goes offline well the bot is running. the bot logs '[NAME] Gateway error' 
- The SDK will keep reconnecting once and a while. when it reconnects it will log as '[NAME] Reconnected as [BOT]'