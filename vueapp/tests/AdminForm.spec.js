import AdminForm from '@/components/games/panic-attack/AdminForm.vue'
import { createStore } from 'vuex'
import { shallowMount } from '@vue/test-utils'

let store
let mutations = {
  updateGameOption: vi.fn()
}

beforeEach(() => {
  store = createStore({
    state: {
      gameOptions: {
        roundsNumber: 3,
        obstaclesSpeed: 10,
        bonusFrequency: 5
      }
    },
    mutations
  })
})

describe('Panic attack - AdminForm.vue', () => {
  it('should commit the vuex updateGameOption after roundsNumber update', () => {
    const wrapper = shallowMount(AdminForm, { global: { plugins: [store] } })

    const input = wrapper.find('#roundsNumber')
    input.setValue(5)
    input.trigger('input')

    expect(mutations.updateGameOption).toBeCalledWith(
      {
        "gameOptions": 
          {"bonusFrequency": 5, "obstaclesSpeed": 10, "roundsNumber": 3 }
      },
      {
          key: 'roundsNumber',
          value: '5'
      })
  })

  
  it('should commit the vuex updateGameOption after obstaclesSpeed update', () => {
    const wrapper = shallowMount(AdminForm, { global: { plugins: [store] } })

    const input = wrapper.find('#obstaclesSpeed')
    input.setValue(20)
    input.trigger('input')

    expect(mutations.updateGameOption).toBeCalledWith(
      {
        "gameOptions": 
          {"bonusFrequency": 5, "obstaclesSpeed": 10, "roundsNumber": 3 }
      },
      {
        "key": "obstaclesSpeed", 
        "value": "20"
      })
  })

  it('should commit the vuex updateGameOption after bonusFrequency update', () => {
    const wrapper = shallowMount(AdminForm, { global: { plugins: [store] } })

    const input = wrapper.find('#bonusFrequency')
    input.setValue(7)
    input.trigger('input')

    expect(mutations.updateGameOption).toBeCalledWith(
      {
        "gameOptions": 
          {"bonusFrequency": 5, "obstaclesSpeed": 10, "roundsNumber": 3 }
      },
      {
        "key": "bonusFrequency", 
        "value": "7"
      })
  })
  

  it('shows every bonus as chosen by default, with a description', () => {
    const wrapper = shallowMount(AdminForm, { global: { plugins: [store] } })

    const cards = wrapper.findAll('[data-bonus]')
    expect(cards).toHaveLength(8)
    cards.forEach((card) => {
      expect(card.attributes('aria-pressed')).toBe('true')
      expect(card.find('.bonus-card__desc').text()).not.toBe('')
    })
  })

  it('removes a bonus from the chosen ones when clicking its card', async () => {
    const wrapper = shallowMount(AdminForm, { global: { plugins: [store] } })

    await wrapper.find('[data-bonus="fog"]').trigger('click')

    const value = mutations.updateGameOption.mock.lastCall[1]
    expect(value.key).toBe('bonusTypes')
    expect(value.value).not.toContain('fog')
    expect(value.value).toHaveLength(7)
  })

  it('adds back a bonus and can choose none of them', async () => {
    store.state.gameOptions.bonusTypes = ['ice']
    const wrapper = shallowMount(AdminForm, { global: { plugins: [store] } })
    expect(wrapper.find('[data-bonus="fog"]').attributes('aria-pressed')).toBe('false')

    await wrapper.find('[data-bonus="fog"]').trigger('click')
    expect(mutations.updateGameOption.mock.lastCall[1].value).toEqual(['ice', 'fog'])

    const none = wrapper.findAll('.link-btn').find((b) => b.text() === 'None')
    await none.trigger('click')
    expect(mutations.updateGameOption.mock.lastCall[1].value).toEqual([])
  })

  it('shows the 11 obstacles, all chosen by default', () => {
    const wrapper = shallowMount(AdminForm, { global: { plugins: [store] } })

    const cards = wrapper.findAll('[data-obstacle]')
    expect(cards).toHaveLength(11)
    cards.forEach((card) => {
      expect(card.attributes('aria-pressed')).toBe('true')
    })
  })

  it('removes an obstacle but always keeps the last one', async () => {
    store.state.gameOptions.obstacleTypes = ['press', 'balls']
    const wrapper = shallowMount(AdminForm, { global: { plugins: [store] } })
    mutations.updateGameOption.mockClear()

    await wrapper.find('[data-obstacle="balls"]').trigger('click')
    expect(mutations.updateGameOption.mock.lastCall[1]).toEqual({
      key: 'obstacleTypes',
      value: ['press']
    })

    store.state.gameOptions.obstacleTypes = ['press']
    await wrapper.vm.$nextTick()
    mutations.updateGameOption.mockClear()
    await wrapper.find('[data-obstacle="press"]').trigger('click')
    expect(mutations.updateGameOption).not.toHaveBeenCalled()
  })

  it('shows the bots level only when there are bots', async () => {
    store.state.gameOptions.botsNumber = '0'
    const wrapper = shallowMount(AdminForm, { global: { plugins: [store] } })
    expect(wrapper.find('[data-level]').exists()).toBe(false)

    store.state.gameOptions.botsNumber = '2'
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('[data-level]')).toHaveLength(3)
  })

  it('changes the number and level of bots', async () => {
    store.state.gameOptions.botsNumber = '2'
    store.state.gameOptions.botsLevel = 'medium'
    const wrapper = shallowMount(AdminForm, { global: { plugins: [store] } })

    await wrapper.find('[aria-label="More bots"]').trigger('click')
    expect(mutations.updateGameOption.mock.lastCall[1]).toEqual({
      key: 'botsNumber',
      value: '3'
    })

    await wrapper.find('[data-level="hard"]').trigger('click')
    expect(mutations.updateGameOption.mock.lastCall[1]).toEqual({
      key: 'botsLevel',
      value: 'hard'
    })
  })
})
