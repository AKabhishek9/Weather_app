import { handle } from '../lib/handler.js';

export default function search(req, res) {
    return handle(req, res, true);
}
