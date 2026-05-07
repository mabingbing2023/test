const { app, BrowserWindow, Tray, Menu, ipcMain, Notification } = require('electron')
const path = require('path')
const log = require('electron-log')

log.transports.file.level = 'info'
log.info('App starting...')

let mainWindow = null
let tray = null
let isQuitting = false

const WORK_TIME = 25 * 60
const SHORT_BREAK = 5 * 60
const LONG_BREAK = 15 * 60
const POMODOROS_BEFORE_LONG_BREAK = 4

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 320,
    height: 420,
    resizable: false,
    frame: false,
    transparent: false,
    backgroundColor: '#1a1a2e',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault()
      mainWindow.hide()
    }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  log.info('Main window created')
}

function createTray() {
  const iconPath = path.join(__dirname, '../src/assets/tray-icon.png')

  try {
    tray = new Tray(iconPath)
  } catch (e) {
    log.warn('Tray icon not found, using default')
    const { nativeImage } = require('electron')
    const emptyIcon = nativeImage.createEmpty()
    tray = new Tray(emptyIcon)
  }

  const contextMenu = Menu.buildFromTemplate([
    { label: '显示窗口', click: () => mainWindow.show() },
    { type: 'separator' },
    { label: '退出', click: () => { isQuitting = true; app.quit() } }
  ])

  tray.setToolTip('番茄钟')
  tray.setContextMenu(contextMenu)

  tray.on('click', () => {
    mainWindow.isVisible() ? mainWindow.hide() : mainWindow.show()
  })

  log.info('Tray created')
}

function showNotification(title, body) {
  if (Notification.isSupported()) {
    new Notification({ title, body }).show()
  }
}

app.whenReady().then(() => {
  log.info('App ready')
  createWindow()
  createTray()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  isQuitting = true
})

ipcMain.handle('show-notification', (event, { title, body }) => {
  showNotification(title, body)
})

ipcMain.handle('minimize-to-tray', () => {
  if (mainWindow) {
    mainWindow.hide()
  }
})

ipcMain.handle('get-work-time', () => WORK_TIME)
ipcMain.handle('get-short-break', () => SHORT_BREAK)
ipcMain.handle('get-long-break', () => LONG_BREAK)
ipcMain.handle('get-pomodoros-before-long-break', () => POMODOROS_BEFORE_LONG_BREAK)