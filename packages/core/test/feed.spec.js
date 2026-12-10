import { once, PassThrough, Readable } from 'stream';
import ezs from '../src';
import Feed from '../src/feed';

ezs.use({
    feedSpecSource(data, feed) {
        if (this.isLast()) {
            return feed.close();
        }
        let i = 0;
        return feed.flow(new Readable({
            objectMode: true,
            read() {
                i += 1;
                this.push({ i });
            },
        }));
    },
    feedSpecFail(data, feed) {
        if (this.isLast()) {
            return feed.close();
        }
        return feed.stop(new Error('other side closed'));
    },
});

describe('feed', () => {
    const { timeout } = ezs.settings.feed;
    beforeEach(() => { ezs.settings.feed.timeout = 300; });
    afterEach(() => { ezs.settings.feed.timeout = timeout; });

    it('closes an autoclose flow whose stream finished while it waited for the reader', async () => {
        const stream = new PassThrough({ objectMode: true });
        const pushed = [];
        let feed;
        const sealed = new Promise((resolve) => {
            feed = new Feed(
                ezs,
                (data) => {
                    pushed.push(data);
                    return false; // the reader is never ready: the flow pauses
                },
                resolve,
                () => {},
                () => {
                    // the stream finishes while the flow is paused
                    stream.end();
                    return once(stream, 'finish');
                },
            );
        });
        feed.engine = { funcName: 'test' };
        feed.flow(stream, { autoclose: true });
        stream.write({ a: 1 });
        await sealed;
        await new Promise((resolve) => setImmediate(resolve));
        expect(pushed).toEqual([{ a: 1 }, null]);
    });

    it('does not throw when an abandoned flow times out after a failure downstream', (done) => {
        const handled = [];
        const input = new PassThrough({ objectMode: true });
        input
            .pipe(ezs('delegate', { script: '[feedSpecSource]\n[feedSpecFail]\n' }))
            .on('data', () => true)
            .on('error', (e) => handled.push(e.message));
        input.end({});
        setTimeout(() => {
            try {
                expect(handled).toHaveLength(1);
                expect(handled[0]).toEqual(expect.stringContaining('other side closed'));
                done();
            } catch (e) {
                done(e);
            }
        }, 1500);
    });
});
