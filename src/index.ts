import type { PusherRealtime, RealtimeConnection, RealtimeTransport } from '@kabinet/api'
import type Pusher from 'pusher-js'

/**
 * The `pusher` transport: a Pusher-protocol server (Reverb, Soketi, Pusher) through pusher-js. Each private channel
 * is authorized at the bootstrap's `auth_endpoint` with the session cookie and the headers the panel gives.
 */
export function pusher(): RealtimeTransport<PusherRealtime> {
  return {
    name: 'pusher',
    connect(config): RealtimeConnection {
      // Loaded on connect: a page with nothing to listen to never loads the client.
      const client = import('pusher-js').then(({ default: Client }) => new Client(config.key, {
        cluster: '', // a self-hosted server: wsHost / wsPort say where it is
        wsHost: config.host,
        wsPort: config.port,
        wssPort: config.port,
        forceTLS: config.scheme === 'https',
        enabledTransports: ['ws', 'wss'],
        channelAuthorization: { endpoint: config.auth_endpoint, transport: 'ajax', headers: config.headers },
      }))
      const subscribers = new Map<string, number>()
      return {
        subscribe(name, subscriber) {
          let unsubscribe: (() => void) | undefined
          let stopped = false
          void client.then((pusher) => {
            if (!stopped) unsubscribe = listen(pusher, subscribers, name, subscriber)
          })
          return () => {
            stopped = true
            unsubscribe?.()
          }
        },
        disconnect: () => void client.then(pusher => pusher.disconnect()),
      }
    },
  }
}

function listen(pusher: Pusher, subscribers: Map<string, number>, name: string, subscriber: Parameters<RealtimeConnection['subscribe']>[1]) {
  const channelName = /^(private|presence)-/.test(name) ? name : `private-${name}`
  const channel = pusher.subscribe(channelName)
  subscribers.set(channelName, (subscribers.get(channelName) ?? 0) + 1)
  const message = (event: string, data: unknown) => {
    if (!event.startsWith('pusher:') && (subscriber.event === undefined || subscriber.event === event)) subscriber.message(data, event)
  }
  const up = () => subscriber.live?.(true)
  // pusher-js resubscribes after a reconnect, which says `subscription_succeeded` again.
  const down = ({ current }: { current: string }) => current !== 'connected' && subscriber.live?.(false)
  channel.bind_global(message)
  channel.bind('pusher:subscription_succeeded', up)
  pusher.connection.bind('state_change', down)
  if (channel.subscribed) up()
  return () => {
    channel.unbind_global(message)
    channel.unbind('pusher:subscription_succeeded', up)
    pusher.connection.unbind('state_change', down)
    const left = (subscribers.get(channelName) ?? 1) - 1
    left > 0 ? subscribers.set(channelName, left) : (subscribers.delete(channelName), pusher.unsubscribe(channelName))
  }
}
