import * as types from './mutation-types'

const actions = {
  openEditMode (context, { product, selectedOptions }) {
    context.commit(types.CART_OPEN_EDIT_MODE, { productId: product.id, qty: product.qty, selectedOptions })
  },
  editModeSetFilters ({ commit }, { filterOptions }) {
    commit(types.CART_EDIT_MODE_SET_FILTERS, { filterOptions })
  },
  editModeSetQty ({ commit }, { qty }) {
    commit(types.CART_EDIT_QTY, { qty })
  },
  closeEditMode ({ commit }) {
    commit(types.CART_CLOSE_EDIT_MODE)
  }
}

export default actions
