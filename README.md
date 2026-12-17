# @kabinet/realtime-pusher

The `pusher` realtime transport for the [kabinet](https://kabinethq.com) panel (`@kabinet/vue`) or any
`@kabinet/api` app: notifications pushed by a Pusher-protocol server (Laravel Reverb, Soketi, Pusher), through
`pusher-js`.

## Use

In the prebuilt panel it is a runtime plugin: on Laravel, `php artisan kabinet:plugin install @kabinet/realtime-pusher`.
The panel loads it at start; a panel without it only polls.

In a frontend of your own, register it:

```ts
import { createKabinet } from '@kabinet/vue'
import { pusher } from '@kabinet/realtime-pusher'

createKabinet({ realtime: [pusher()] }).mount('#app')
```

It is used when the bootstrap's `notifications.realtime.transport` is `pusher`. It connects to the host and port
the bootstrap names, asks the bootstrap's `auth_endpoint` to sign the private channel `private-kabinet.users.{id}`
(with the session cookie, CSRF and protocol headers), and refreshes the notifications on each event. Any other
channel (`useChannel`) shares the connection: `orders.42` is subscribed as `private-orders.42`.

It implements `RealtimeTransport` from `@kabinet/api` and has no Vue dependency. The package exports its
TypeScript source; the app's bundler compiles it.

## Learn more

- Realtime notifications: https://kabinethq.com/guide/frontend#realtime-notifications

## License

Not licensed yet.
