package org.graphbackend;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = "spring.flyway.validate-on-migrate=false")
class GraphBackendApplicationTests {

    @Test
    void contextLoads() {
    }

}
