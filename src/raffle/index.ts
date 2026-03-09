export { Raffle as ContractClass } from './Raffle';

export function abort(
    message: string | null,
    fileName: string | null,
    lineNumber: u32,
    columnNumber: u32,
): void {
    throw new Error('abort');
}