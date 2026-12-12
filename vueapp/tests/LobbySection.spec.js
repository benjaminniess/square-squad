import LobbySection from '@/components/LobbySection.vue'
import { shallowMount, config } from '@vue/test-utils'

config.global.mocks['$store'] = {
  state: {
    socket: {
      id: 'n7BGXs8MCOWDd3hvAAAR',
      on: () => {}
    },
    socketId: 'n7BGXs8MCOWDd3hvAAAR'
  }
}

describe('LobbySection.vue', () => {
  const wrapper = shallowMount(LobbySection, {
    props: {
      players: [
        {
          color: '#FF0000',
          id: 'n7BGXs8MCOWDd3hvAAAR',
          isAdmin: true,
          nickname: 'Tester Admin',
          score: 0
        },
        {
          color: '#00FF00',
          id: '"a6fJks8MCOWDd5ucBBBV"',
          isAdmin: false,
          nickname: 'Tester client',
          score: 0
        }
      ],
      room: {
        roomSlug: 'room-slug',
        roomName: 'The Room name',
        gameStatus: 'waiting'
      }
    }
  })

  it('should render the room name', () => {
    expect(wrapper.find('h3.rooms-list__title').text()).toContain(
      'The Room name'
    )
  })

  it('should have 2 players', () => {
    expect(wrapper.findAll('ul.players-list li').at(0).text()).toContain(
      'Tester Admin'
    )
    expect(wrapper.findAll('ul.players-list li').at(1).text()).toContain(
      'Tester client'
    )
  })

  it('should show that current player is admin', () => {
    expect(wrapper.findAll('ul.players-list li').at(0).find('.tag--admin').exists()).toBe(true)
  })

  it('should show that current player is flagged as current player', () => {
    expect(wrapper.findAll('ul.players-list li').at(0).find('.tag--you').exists()).toBe(true)
  })

  it('should show admin form to the admin player', () => {
    expect(wrapper.findComponent({ name: 'AdminForm' }).exists()).toBe(true)
  })

  it('should show that current player is not admin anymore', async () => {
    await wrapper.setProps({
      players: [
        {
          color: '#FF0000',
          id: 'n7BGXs8MCOWDd3hvAAAR',
          isAdmin: false, // Not admin anymore
          nickname: 'Tester Admin',
          score: 0
        },
        {
          color: '#00FF00',
          id: '"a6fJks8MCOWDd5ucBBBV"',
          isAdmin: false, // is now admin
          nickname: 'Tester client',
          score: 0
        }
      ],
      room: {
        roomSlug: 'room-slug',
        roomName: 'The Room name',
        gameStatus: 'waiting'
      }
    })
    expect(wrapper.findAll('ul.players-list li').at(0).find('.tag--admin').exists()).toBe(false)
  })

  it('should show still that current player is flagged as current player', () => {
    expect(wrapper.findAll('ul.players-list li').at(0).find('.tag--you').exists()).toBe(true)
  })

  it('should not show admin form to the admin player', () => {
    expect(wrapper.findComponent({ name: 'AdminForm' }).exists()).toBe(false)
  })
})

describe('LobbySection.vue bots', () => {
  function mountLobby(emit, botsNumber) {
    return shallowMount(LobbySection, {
      global: {
        mocks: {
          $store: {
            state: {
              socket: { on: () => {}, emit },
              socketId: 'admin-id',
              gameOptions: { botsNumber, botsLevel: 'hard' }
            }
          }
        }
      },
      props: {
        players: [
          { id: 'admin-id', isAdmin: true, nickname: 'Admin', color: '#f00' },
          { id: 'bot-1', isBot: true, nickname: 'Bot 1', color: '#5d6d7e' }
        ],
        room: { roomSlug: 'room-slug', roomName: 'Room' }
      }
    })
  }

  it('sends the bots settings of the admin to show them to everyone', () => {
    const emit = vi.fn()
    mountLobby(emit, '2')
    expect(emit).toHaveBeenCalledWith('room-bots', {
      roomSlug: 'room-slug',
      botsNumber: '2',
      botsLevel: 'hard'
    })
  })

  it('flags bots in the players list', () => {
    const wrapper = mountLobby(vi.fn(), '1')
    const items = wrapper.findAll('ul.players-list li')
    expect(items.at(1).find('.tag--bot').exists()).toBe(true)
    expect(items.at(0).find('.tag--bot').exists()).toBe(false)
  })
})
