import { defineMomarkElement } from './element'

// 引入即注册 <momark-editor>，方便 PHP / Java 后台直接 script 标签接入
defineMomarkElement()

export { defineMomarkElement }
export const version = '0.1.3'
