import {requireRule, frozen} from './player.js';
import {candidateId} from './candidates.js';
import {realConfiguration} from './card-runtime.js';
import {createBattleSession, createRuleHost} from './battle-session.js';
import {approvedOpening, localProfile} from './profile-local-duel.js';

export {candidateId};
export const localPveRules = 'chain-timing-165-169';

export function createDuel(config) {
  return createBattleSession(localProfile(config, approvedOpening));
}

export function createLocalPveDuel(config) {
  return createBattleSession(localProfile(config, approvedOpening), true);
}

export function createFriendlyDuel(config, observeInput) {
  return createBattleSession(localProfile(config, approvedOpening), true, observeInput);
}

export function createMatchedDuel(config, observeInput) {
  return createBattleSession(localProfile(config, {...approvedOpening, fixedFirst:true}), true, observeInput);
}
export {assertMatchedDeck} from './profile-local-duel.js';

export function createMatch(config) {
  const real = realConfiguration(config), realOwner = config.owner;
  const kernel = createRuleHost(config, real), {host, open} = kernel;
  return Object.freeze({
    openWindow(options) {
      requireRule(!real, '真实规则只接受useCard入口'); return open(options);
    },
    ...(real ? {
      canUseCard: input => host.cards.status(input),
      useCard(input) {
        const result = host.cards.status(input);
        if (result.kind !== 'legal') return result;
        return open({owner: realOwner, initial: host.cards.create(input)});
      },
      advancePhase(next) {
        requireRule(kernel.idle() && kernel.phase() === 'main1' && next === 'main2', '不支持的真实阶段推进');
        kernel.setPhase(next);
      }
    } : {}),
    advanceTurn(seat) {
      requireRule(!real, '不支持完整真实回合推进');
      requireRule(kernel.idle(), '只能在窗口全部关闭后推进回合');
      kernel.setTurn(seat);
    },
    end: host.end,
    snapshot: kernel.snapshot,
    trace: kernel.trace
  });
}

export async function replay(config, commands, effects) {
  const match = createMatch(config), windows = new Map();
  const effectOf = key => { requireRule(effects[key], '未知重放效果：' + key); return effects[key]; };
  for (const command of commands) {
    if (command.type === 'open') {
      requireRule(!windows.has(command.key), '重放窗口键不能重复');
      const initial = command.initial ? {...command.initial, effect: effectOf(command.initial.effect)} : undefined;
      const window = match.openWindow({owner: command.owner, initial}); windows.set(command.key, window);
      if (window.state !== 'queued') {
        await window.ready;
        if (window.state === 'closing') await window.closed;
      }
      continue;
    }
    if (command.type === 'turn') { match.advanceTurn(command.firstSeat); continue; }
    if (command.type === 'end') { await match.end(); continue; }
    const window = windows.get(command.window);
    requireRule(window, '未知重放窗口');
    if (window.state === 'preparing') await window.ready;
    if (command.type === 'offer') window.offer(command.owner, {...command.candidate, effect: effectOf(command.candidate.effect)});
    else if (command.type === 'collect') window.collect(command.owner);
    else if (command.type === 'pass') await window.pass(command.owner, command.requestId);
    else if (command.type === 'choose') await window.choose(command.owner, command.requestId, command.answer);
    else if (command.type === 'resolve') await window.resolve(command.owner);
    else if (command.type === 'close') await window.close(command.owner, command.reason);
    else throw new Error('未知重放命令：' + command.type);
  }
  return frozen({trace: match.trace(), state: match.snapshot()});
}
