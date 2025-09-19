export default {
    preset: "ts-jest/presets/js-with-ts-esm",
    testEnvironment: "node",
    roots: ["<rootDir>/tests"],
    moduleFileExtensions: ["ts", "js", "json", "node"],
    transform: {
        "^.+\\.(ts|tsx)$": ["ts-jest", { useESM: true }],
    },
    extensionsToTreatAsEsm: [".ts"],
    globals: {
        "ts-jest": {
            useESM: true,
            tsconfig: "<rootDir>/tsconfig.json",
        },
    },
};
