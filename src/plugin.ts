// The entry of the runtime build (`loadPlugins`): the prebuilt panel gets this transport only when it is installed.
import { pusher } from './index'

export default { realtime: [pusher()] }
