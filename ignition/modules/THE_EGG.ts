import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("THE_EGGModule", (m) => {
    const egg = m.contract("THE_EGG");

    return { egg };
});