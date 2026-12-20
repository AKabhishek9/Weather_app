import { handle } from '../lib/handler.js';

export default function weather(req, res) {
    return handle(req, res, false);
}
