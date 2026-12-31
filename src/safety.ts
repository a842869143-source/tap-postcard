// Fictional, inert prompts. No actual URL, number, account or verification code.
// See notes/safety.md for the public consumer-protection guidance and scope.
type Words = readonly [string, string]
interface Scene {
  id: 'parcel' | 'family' | 'code' | 'screen'
  from: Words
  request: Words
  safer: Words
  risky: Words
  why: Words
  reminder: Words
}

export const situations: readonly Scene[] = [
  {
    id: 'parcel',
    from: ['快递短信', 'Parcel text'],
    request: [
      '短信说快递地址有误，要你点短信里的链接改地址。',
      'A text says the address on a parcel is wrong. It asks you to fix it using a link.',
    ],
    safer: ['自己打开购物应用查订单', 'Open my usual shopping app to check'],
    risky: ['点短信里的链接看看', 'Try the link in the text'],
    why: [
      '短信里的链接可能是假网站。自己打开常用的购物应用，在订单里核对物流。',
      'The link could lead to a fake site. Open your usual app yourself and check the order there.',
    ],
    reminder: ['陌生链接先别点', 'Skip unexpected links'],
  },
  {
    id: 'family',
    from: ['新号码的留言', 'New number'],
    request: [
      '有人说是家里人，刚换号码，急着借钱，还让你别告诉别人。',
      'Someone claiming to be family says they changed numbers and urgently need money. They ask for secrecy.',
    ],
    safer: ['先停下，用原来存的号码核实', 'Stop and call the number I already had'],
    risky: ['只在新号码上问是不是本人', 'Ask the new number to confirm who they are'],
    why: [
      '用新号码回复的可能还是同一个骗子。先别转钱，用原来存的号码或当面核实。',
      'The same person controls the new number. Don’t send money. Check in person or use a number you already trust.',
    ],
    reminder: ['借钱先找本人核实', 'Check with family directly'],
  },
  {
    id: 'code',
    from: ['自称银行的来电', 'Unexpected bank call'],
    request: [
      '对方说账户有问题，让你把刚收到的短信验证码念给他。',
      'A caller says your account has a problem and asks you to read out a code you just received.',
    ],
    safer: ['挂断，自己打卡背面的电话', 'Hang up and call the number on my card'],
    risky: ['把验证码念给对方', 'Read the code to the caller'],
    why: [
      '验证码要自己保管。挂断后，从银行卡背面找客服电话核实，别用对方给的号码。',
      'Keep your verification code private. Hang up and call the number on your card, not one supplied by the caller.',
    ],
    reminder: ['验证码不告诉别人', 'Keep codes to yourself'],
  },
  {
    id: 'screen',
    from: ['自称客服的来电', 'Unexpected support call'],
    request: [
      '对方说你开通了收费服务，让你共享屏幕，帮你取消扣费。',
      'A caller claims you signed up for a paid service. They ask to see your screen to cancel it.',
    ],
    safer: ['拒绝共享，找官方客服核实', 'Decline and contact support independently'],
    risky: ['让来电的人看我的屏幕', 'Let the caller see my screen'],
    why: [
      '共享屏幕可能暴露短信和账户信息。挂断电话，自己从官方应用里找客服。',
      'Screen sharing can expose messages and account details. Hang up and contact support through the official app.',
    ],
    reminder: ['陌生来电不共享屏幕', 'Keep your screen private'],
  },
] as const

// Keep the choices stationary for a retry. Swap sides between rounds so
// a remembered button position is not the only way to finish.
export function answerOrder(index: number, round: number) {
  return (index === 1 || index === 2) !== (round % 2 === 1)
    ? (['safer', 'risky'] as const)
    : (['risky', 'safer'] as const)
}
