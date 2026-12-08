// Operation symbols, as shown to the player.
export const OP = {
  ADD: '+',
  SUB: '−',
  MUL: '×',
  DIV: '÷',

  all: function() {
    return [this.ADD, this.SUB, this.MUL, this.DIV]
  }
}

/** Each operation's id, naming its spoken name in src/locales/<language>/chainulus.json ("operators.<id>"). */
export const OP_ID = {
  [OP.ADD]: 'add',
  [OP.SUB]: 'sub',
  [OP.MUL]: 'mul',
  [OP.DIV]: 'div',
}
