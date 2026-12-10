// Operation symbols, as shown to the player.
export const OP = {
  ADD: '+',
  SUB: '−',
  MUL: '×',
  DIV: '÷',
  /** Concatenation: glues the digits of two numbers together (1 ∥ 2 = 12). */
  CAT: '∥',

  all: function() {
    return [this.ADD, this.SUB, this.MUL, this.DIV, this.CAT]
  }
}

/** Each operation's id, naming its spoken name in src/locales/<language>/chainulus.json ("operators.<id>"). */
export const OP_ID = {
  [OP.ADD]: 'add',
  [OP.SUB]: 'sub',
  [OP.MUL]: 'mul',
  [OP.DIV]: 'div',
  [OP.CAT]: 'cat',
}
