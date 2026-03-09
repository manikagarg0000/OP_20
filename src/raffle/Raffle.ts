import { u256 } from '@btc-vision/as-bignum/assembly';
import {
    Blockchain,
    BytesWriter,
    Calldata,
    OP20,
    OP20InitParameters,
    StoredU256,
    SafeMath,
} from '@btc-vision/btc-runtime/runtime';

@final
export class Raffle extends OP20 {

    private _ticketPrice: StoredU256 = new StoredU256(Blockchain.contractAddress, 1, u256.Zero);
    private _prizePool: StoredU256 = new StoredU256(Blockchain.contractAddress, 2, u256.Zero);
    private _totalTickets: StoredU256 = new StoredU256(Blockchain.contractAddress, 3, u256.Zero);
    private _raffleOpen: StoredU256 = new StoredU256(Blockchain.contractAddress, 4, u256.Zero);
    private _winnerIndex: StoredU256 = new StoredU256(Blockchain.contractAddress, 5, u256.Zero);

    public constructor() {
        super();
    }

    public override onDeployment(_calldata: Calldata): void {
        // Token setup
        const maxSupply: u256 = u256.fromString('1000000000000000000000000000');
        const decimals: u8 = 18;
        const name: string = 'BDC Raffle';
        const symbol: string = 'BDCR';
        this.instantiate(new OP20InitParameters(maxSupply, decimals, name, symbol));
        this._mint(Blockchain.tx.origin, maxSupply);

        // Ticket price: 10000 satoshis
        this._ticketPrice.set(u256.fromU64(10000));
        this._raffleOpen.set(u256.fromU32(1));
        this._totalTickets.set(u256.Zero);
        this._prizePool.set(u256.Zero);
    }

    public override onUpdate(_calldata: Calldata): void {
        super.onUpdate(_calldata);
    }

    // Buy ticket — pay with tBTC
    @method()
    @returns({ name: 'ticketId', type: ABIDataTypes.UINT256 })
    public buyTicket(_calldata: Calldata): BytesWriter {
        assert(u256.eq(this._raffleOpen.get(), u256.fromU32(1)), 'Raffle is closed');

        const total = this._totalTickets.get();
        const newTotal = SafeMath.add(total, u256.fromU32(1));
        this._totalTickets.set(newTotal);

        const pool = this._prizePool.get();
        this._prizePool.set(SafeMath.add(pool, this._ticketPrice.get()));

        const writer = new BytesWriter(32);
        writer.writeU256(total);
        return writer;
    }

    // Draw winner — only owner
    @method()
    @returns({ name: 'winnerTicket', type: ABIDataTypes.UINT256 })
    public drawWinner(_calldata: Calldata): BytesWriter {
        this.onlyDeployer(Blockchain.tx.sender);
        assert(u256.eq(this._raffleOpen.get(), u256.fromU32(1)), 'Already drawn');

        const total = this._totalTickets.get();
        assert(!u256.eq(total, u256.Zero), 'No tickets sold');

        // Random using block number
        const blockNum = u256.fromU64(Blockchain.blockNumber);
        const rand = SafeMath.add(blockNum, total);
        const winnerTicket = u256.div(rand, u256.fromU32(2));

        this._winnerIndex.set(winnerTicket);
        this._raffleOpen.set(u256.Zero);

        const writer = new BytesWriter(32);
        writer.writeU256(winnerTicket);
        return writer;
    }

    // Get info
    @method()
    @returns({ name: 'totalTickets', type: ABIDataTypes.UINT256 })
    public getTotalTickets(_calldata: Calldata): BytesWriter {
        const writer = new BytesWriter(32);
        writer.writeU256(this._totalTickets.get());
        return writer;
    }

    @method()
    @returns({ name: 'winner', type: ABIDataTypes.UINT256 })
    public getWinner(_calldata: Calldata): BytesWriter {
        const writer = new BytesWriter(32);
        writer.writeU256(this._winnerIndex.get());
        return writer;
    }

    @method()
    @returns({ name: 'prizePool', type: ABIDataTypes.UINT256 })
    public getPrizePool(_calldata: Calldata): BytesWriter {
        const writer = new BytesWriter(32);
        writer.writeU256(this._prizePool.get());
        return writer;
    }
}