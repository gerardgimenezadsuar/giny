import { useCallback } from 'react'


export type NotificationProps = (title: string, body?: string) => Promise<void>

export const notify = async (title: string, body?: string): Promise<void> => {
	try {
		const settings = await window.settings.get()
		const notificationsEnabled = settings?.notificationsEnabled !== false
		const isAppHidden = typeof document !== 'undefined' && (document.hidden || !document.hasFocus())

		if (!notificationsEnabled || !isAppHidden || !('Notification' in window)) return

		const send = () => {
			try {
				new Notification(title, body ? { body } : undefined)
			} catch {
				// ignore
			}
		}

		if (Notification.permission === 'granted') {
			send()
		} else if (Notification.permission === 'default') {
			try {
				const perm = await Notification.requestPermission()
				if (perm === 'granted') send()
			} catch {
				// ignore
			}
		}
	} catch {
		// ignore
	}
}

export const useNotification = (): NotificationProps => {
	const notify: NotificationProps = useCallback(async (title: string, body?: string) => {
		return notify(title, body)
	}, [])
	return notify
}


