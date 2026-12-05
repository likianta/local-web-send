# Local Send

A small self-hosted web app for sharing text, photos, and files between devices on the same Wi-Fi network. It also lets phones browse the host computer, pick individual files, and link PC folders into a shared space.

## Features

- Real-time text, photo, and file sharing over the local network
- Copy text with one tap; preview and download images and files
- Pick a file from the host computer and share it with every connected device
- Link PC folders into the shared space
- Browse, download, upload, rename, and delete inside linked folders
- Deletions inside linked folders are moved to the system Trash
- File and folder details show the link UID, symlink time, and original absolute path
- Message history and links survive server restarts

## Requirements

- Node.js 18 or newer
- npm
- All devices on the same local network (LAN / Wi-Fi)

## Install

```bash
cd local-web-send
npm install
```

## Start

Pass the folder that phones are allowed to browse with `--home`:

```bash
# macOS / Linux
npm start -- --home=/Users/Likianta/Desktop

# Windows
npm start -- --home=C:/Likianta
```

The `--` is required so npm forwards the argument to the Node.js process.

If `--home` is omitted, the app uses `os.homedir()`.

On startup the terminal prints the local and LAN addresses, for example:

```text
  Local:  http://localhost:2017
  Phone:  http://192.168.1.20:2017
```

Open the printed `Phone` address in a mobile browser connected to the same Wi-Fi.

### Options

| Option | Description |
| --- | --- |
| `--home=<path>` or `--home <path>` | Root folder for the PC file picker and folder linker. Also referred to as `DATA_PICKER_HOME`. Paths outside this folder cannot be browsed, picked, or linked. Defaults to `os.homedir()`. |
| `PORT` (environment variable) | HTTP port. Defaults to `2017`. |
| `HOST` (environment variable) | Bind address. Defaults to `0.0.0.0`. |

Examples:

```bash
npm start -- --home=/Users/Likianta/Desktop
npm start -- --home /Users/Likianta/Desktop
PORT=3000 npm start -- --home=/Users/Likianta/Desktop
```

## Usage Scenarios

### Share between phones and computers

Open the app on any device on the same Wi-Fi. Text, photos, and files sent from one device appear on all other connected devices immediately. Received text can be copied, and received images or files can be downloaded.

### Pick a file from the PC

Tap **Pick file from PC**, browse inside `DATA_PICKER_HOME`, and choose a file. The file is linked into `data/shared/file-picks/<uid>` and appears as a message on every device. The original PC file is not copied or modified.

If two picked files have the same name, open **Details** on either message to tell them apart by their UID, symlink time, and original path. The same panel can download the file or remove it from the shared space. Removal deletes the symlink and its message; the original PC file remains untouched.

### Link a PC folder

Tap **Link folder from PC**, navigate to a folder inside `DATA_PICKER_HOME`, and confirm. The folder appears under **Shared folders** and is linked as `data/shared/<uid>`.

Open the linked folder to:

- download files
- upload files from the phone
- rename files and folders
- delete entries (moved to the system Trash)

Removing a link from its details panel deletes only the symlink and the UID record. The original folder and its contents are never deleted.

## Data and Safety

All shared links are stored in the local `data/` directory:

```text
data/messages.json      message history
data/shares.json        linked folders (UID to absolute path)
data/file-picks.json    picked files (UID to absolute path)
data/uploads/           files uploaded from phones
data/shared/<uid>       symlinks to linked folders
data/shared/file-picks/<uid>  symlinks to picked files
```

- Data stays on the host machine; nothing is sent to a cloud service.
- Removing a linked file or folder never deletes the original PC content.
- To reset the app, stop the server and delete `data/`.
- The app has no authentication. Use it only on a trusted local network.
- Hidden files (names beginning with `.`) are not shown in the browser.
- Upload limit: 200 MB per file and 10 files per request.

## Scripts

| Command | Description |
| --- | --- |
| `npm start` | Build Tailwind CSS and start the server |
| `npm run dev` | Build CSS and start Node.js in watch mode |
| `npm run build:css` | Build `public/styles.css` from `src/input.css` |

## Notes

- On Windows, creating symlinks usually requires enabling Developer Mode or running the terminal as Administrator.
- Deletion inside linked folders uses the operating system Trash (macOS Trash, Windows Recycle Bin).
- If a phone cannot connect, check that the computer firewall allows Node.js and that the Wi-Fi network does not block device-to-device traffic.
