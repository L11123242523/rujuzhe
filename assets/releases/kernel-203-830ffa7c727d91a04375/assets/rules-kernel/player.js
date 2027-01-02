export function requireRule(ok, message) {
  if (!ok) throw new Error(message);
}

export function textId(value, label) {
  requireRule(typeof value === 'string' && value.length > 0, label + '必须是非空字符串');
  return value;
}

export function failureMessage(error) {
  return typeof error?.message === 'string' ? error.message : String(error);
}

export function frozen(value) {
  if (value === null || typeof value !== 'object') return value;
  const result = Array.isArray(value) ? value.map(frozen)
    : Object.fromEntries(Object.entries(value).map(([key, item]) => [key, frozen(item)]));
  return Object.freeze(result);
}

export class Players {
  #players;
  constructor(input) {
    requireRule(Array.isArray(input) && input.length >= 2, '至少需要两个玩家');
    const ids = new Set(), seats = new Set();
    this.#players = Object.freeze(input.map(player => {
      const id = textId(player.id, '玩家ID'), seat = textId(player.seat, '座位');
      requireRule(!ids.has(id) && !seats.has(seat), '玩家和座位不能重复');
      ids.add(id); seats.add(seat);
      const controller = player.controller;
      requireRule(controller && ['human', 'ai', 'script'].includes(controller.kind), '控制器类型无效');
      textId(controller.id, '控制器ID');
      if (player.accountId != null) textId(player.accountId, '账号ID');
      return frozen({id, seat, controller: {id: controller.id, kind: controller.kind},
        ownerId: textId(player.ownerId ?? id, '归属ID'), accountId: player.accountId ?? null});
    }));
  }
  at(seat) {
    const player = this.#players.find(item => item.seat === seat);
    requireRule(player, '未知座位：' + seat);
    return player;
  }
  next(seat) {
    this.at(seat);
    return this.#players[(this.#players.findIndex(item => item.seat === seat) + 1) % this.#players.length].seat;
  }
  all() { return this.#players; }
}
