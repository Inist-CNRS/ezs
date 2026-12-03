import { resolve } from 'path';
import File, { useFile } from '../src/file';
import ezs from '../src';

describe('File ', () => {
    it('load content', (done) => {
        const content = File(ezs, resolve(__dirname, './transit.ini'));
        expect(content).toEqual('[transit]\n\n');
        done();
    });
    it('unable to load content', (done) => {
        const content = File(ezs, './XXXXXXXXXXX.XXX');
        expect(content).toBeFalsy();
        done();
    });
    it('unable to load invalid content', (done) => {
        const content = File(ezs, resolve(__dirname, '../examples/'));
        expect(content).toBeFalsy();
        done();
    });
    it('adds the folder of a file once, however many times it is read', () => {
        File(ezs, resolve(__dirname, './transit.ini'));
        const count = ezs.getPath().length;
        File(ezs, resolve(__dirname, './transit.ini'));
        File(ezs, resolve(__dirname, './json.ini'));
        expect(ezs.getPath()).toHaveLength(count);
        expect(ezs.getPath()).toContain(__dirname);
    });
});

describe('useFile ', () => {
    it('with ', (done) => {
        const content = useFile(ezs, '../../basics/src/index.js');
        expect(content).toEqual(expect.stringContaining('src/index.js'));
        expect(content).toEqual(expect.not.stringContaining('../..'));
        done();
    });
    it('does not search the folders for a plugin found by its name', () => {
        const getPath = jest.fn(() => ezs.settings.pluginPaths);
        const content = useFile({ getPath }, 'debug');
        expect(content).toEqual(expect.stringContaining('debug'));
        expect(getPath).not.toHaveBeenCalled();
    });
});
