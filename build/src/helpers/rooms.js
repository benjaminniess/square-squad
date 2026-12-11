"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Rooms = void 0;
const room_1 = require("../entities/room");
const helpers = require('../helpers/helpers');
const _ = require('lodash');
class Rooms {
    static instance;
    rooms;
    io = null;
    constructor() {
        if (!Rooms.instance) {
            Rooms.instance = this;
            this.rooms = {};
        }
    }
    getInstance() {
        return Rooms.instance;
    }
    /**
     * Allows to inject IO dependency after construct call
     * Used in controllers after express app exists
     *
     * @param {} io: the socket io server object
     */
    injectIo(io) {
        this.io = io;
    }
    getRooms() {
        return this.rooms;
    }
    deleteRoom(roomSlug) {
        if (typeof this.rooms[roomSlug] !== 'undefined') {
            this.rooms[roomSlug].getGame().destroy();
            delete this.rooms[roomSlug];
            return true;
        }
        return false;
    }
    /**
     * @param {number} gracePeriod: ms during which an empty room is kept after
     * its last activity, so that a creator can join it or a player reload
     */
    deleteEmptyRooms(gracePeriod = 30000) {
        let rooms = this.getRooms();
        if (!rooms) {
            return false;
        }
        let hasDeletedRooms = false;
        const now = Date.now();
        _.forEach(rooms, (room) => {
            if (room.getPlayers().length <= 0 &&
                now - room.getLastActivity() >= gracePeriod) {
                this.deleteRoom(room.getSlug());
                hasDeletedRooms = true;
            }
        });
        return hasDeletedRooms;
    }
    getRoomsData() {
        let roomsData = [];
        let rooms = this.getRooms();
        if (!rooms) {
            return [];
        }
        _.forEach(rooms, (room) => {
            roomsData.push(room.getBasicData());
        });
        return roomsData;
    }
    createRoom(roomName) {
        let roomSlug = helpers.stringToSlug(roomName);
        if (typeof this.rooms[roomSlug] !== 'undefined' || roomName === '') {
            return null;
        }
        this.rooms[roomSlug] = new room_1.Room(roomSlug, roomName, this.io);
        return roomSlug;
    }
    getRoom(roomSlug) {
        if (typeof this.rooms[roomSlug] !== 'undefined') {
            return this.rooms[roomSlug];
        }
        else {
            return null;
        }
    }
}
exports.Rooms = Rooms;
